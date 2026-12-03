import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getRequestHeader } from "@tanstack/react-start/server";

const businessId = z.string().uuid();

export const getWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [profile, roles, businesses, branches, subscriptions, plans] = await Promise.all([
      context.supabase.from("profiles").select("*").eq("id", context.userId).single(),
      context.supabase.from("user_roles").select("*").order("created_at"),
      context.supabase.from("businesses").select("*").order("created_at"),
      context.supabase.from("branches").select("*").order("is_main", { ascending: false }),
      context.supabase
        .from("subscriptions")
        .select("*, subscription_plans(*)")
        .order("created_at", { ascending: false }),
      context.supabase
        .from("subscription_plans")
        .select("*")
        .eq("active", true)
        .order("sort_order"),
    ]);
    const error =
      profile.error ??
      roles.error ??
      businesses.error ??
      branches.error ??
      subscriptions.error ??
      plans.error;
    if (error) throw new Error("We could not load your workspace. Please try again.");
    return {
      userId: context.userId,
      profile: profile.data,
      roles: roles.data ?? [],
      businesses: businesses.data ?? [],
      branches: branches.data ?? [],
      subscriptions: subscriptions.data ?? [],
      plans: plans.data ?? [],
    };
  });

export const getDashboard = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ businessId }).parse(data))
  .middleware([requireSupabaseAuth])
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("is_business_member", {
      _business_id: data.businessId,
    });
    if (!allowed) throw new Error("You do not have access to this business.");
    const since = new Date();
    since.setUTCDate(since.getUTCDate() - 30);
    const [sales, expenses, stock, customers, purchases] = await Promise.all([
      context.supabase
        .from("sales")
        .select("*, customers(name), sale_items(*)")
        .eq("business_id", data.businessId)
        .gte("sold_at", since.toISOString())
        .order("sold_at", { ascending: false })
        .limit(500),
      context.supabase
        .from("expenses")
        .select("*")
        .eq("business_id", data.businessId)
        .gte("expense_date", since.toISOString().slice(0, 10))
        .order("expense_date", { ascending: false })
        .limit(500),
      context.supabase
        .from("product_stock")
        .select("*, products(name,kind)")
        .eq("business_id", data.businessId)
        .limit(500),
      context.supabase
        .from("customers")
        .select("id", { count: "exact", head: true })
        .eq("business_id", data.businessId),
      context.supabase
        .from("purchase_orders")
        .select("total,paid_amount")
        .eq("business_id", data.businessId)
        .limit(500),
    ]);
    const error =
      sales.error ?? expenses.error ?? stock.error ?? customers.error ?? purchases.error;
    if (error) throw new Error("Dashboard data could not be loaded.");
    const { data: totals, error: totalsError } = await context.supabase.rpc("dashboard_totals", {
      _business_id: data.businessId,
    });
    if (totalsError) throw new Error("Dashboard totals could not be loaded.");
    const values = z
      .object({ sales: z.number(), expenses: z.number(), profit: z.number(), debts: z.number() })
      .parse(totals);
    const totalSales = values.sales;
    const totalExpenses = values.expenses;
    const outstandingDebts = values.debts;
    const supplierBalances = (purchases.data ?? []).reduce(
      (sum, item) => sum + Math.max(0, Number(item.total) - Number(item.paid_amount)),
      0,
    );
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setUTCDate(date.getUTCDate() - (6 - index));
      const key = date.toISOString().slice(0, 10);
      return {
        date: key,
        label: date.toLocaleDateString("en", { weekday: "short", timeZone: "UTC" }),
        sales: (sales.data ?? [])
          .filter((sale) => sale.sold_at.slice(0, 10) === key)
          .reduce((sum, sale) => sum + Number(sale.total), 0),
        expenses: (expenses.data ?? [])
          .filter((item) => item.expense_date === key)
          .reduce((sum, item) => sum + Number(item.amount), 0),
      };
    });
    return {
      totalSales,
      totalExpenses,
      netProfit: values.profit,
      outstandingDebts,
      supplierBalances,
      customerCount: customers.count ?? 0,
      lowStock: (stock.data ?? []).filter((item) => item.quantity <= item.reorder_level),
      recentSales: (sales.data ?? []).slice(0, 8),
      recentExpenses: (expenses.data ?? []).slice(0, 5),
      chart: days,
    };
  });

const inviteSchema = z.object({
  businessId,
  email: z.string().trim().email().max(255),
  role: z.enum(["manager", "accountant", "cashier", "salesperson", "storekeeper"]),
  branchId: z.string().uuid(),
  customRoleId: z.string().uuid().nullable().optional(),
});

export const inviteEmployee = createServerFn({ method: "POST" })
  .inputValidator((data) => inviteSchema.parse(data))
  .middleware([requireSupabaseAuth])
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_business_role", {
      _business_id: data.businessId,
      _roles: ["owner"],
    });
    const { data: active } = await context.supabase.rpc("business_has_access", {
      _business_id: data.businessId,
    });
    if (!allowed || !active)
      throw new Error("Only owners with an active subscription can invite staff.");
    const { data: subscription } = await context.supabase
      .from("subscriptions")
      .select("subscription_plans(employee_limit)")
      .eq("business_id", data.businessId)
      .in("status", ["trialing", "active"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { count } = await context.supabase
      .from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("business_id", data.businessId);
    const limit = subscription?.subscription_plans?.employee_limit ?? 1;
    if ((count ?? 0) >= limit) throw new Error(`Your plan allows up to ${limit} team members.`);
    const { data: branch, error: branchCheckError } = await context.supabase
      .from("branches")
      .select("id")
      .eq("id", data.branchId)
      .eq("business_id", data.businessId)
      .maybeSingle();
    if (branchCheckError || !branch) throw new Error("Choose a branch in this business.");
    if (data.customRoleId) {
      const { data: template } = await context.supabase.from("role_templates").select("id").eq("id", data.customRoleId).eq("business_id", data.businessId).maybeSingle();
      if (!template) throw new Error("Choose a custom role in this business.");
    }
    const assignedRole = data.customRoleId ? "salesperson" : data.role;
    const origin = getRequestHeader("origin");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: invited, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      ...(origin?.startsWith("http") ? { redirectTo: `${origin}/auth` } : {}),
    });
    if (error) throw new Error(error.message);
    const { error: roleError } = await context.supabase
      .from("user_roles")
      .insert({ user_id: invited.user.id, business_id: data.businessId, role: assignedRole, custom_role_id: data.customRoleId ?? null });
    if (roleError)
      throw new Error(
        "The invitation was sent, but the role could not be assigned. Contact support.",
      );
    const { error: branchError } = await context.supabase
      .from("branch_memberships")
      .insert({ business_id: data.businessId, branch_id: data.branchId, user_id: invited.user.id });
    if (branchError)
      throw new Error("The invitation was sent, but branch access could not be assigned.");
    await context.supabase
      .from("employee_invitations")
      .insert({
        business_id: data.businessId,
        email: data.email,
        role: assignedRole,
        branch_id: data.branchId,
        invited_by: context.userId,
      });
    return { id: invited.user.id, email: data.email };
  });
