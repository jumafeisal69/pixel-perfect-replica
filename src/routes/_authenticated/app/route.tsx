import { createFileRoute } from "@tanstack/react-router";
import { WorkspaceShell } from "@/components/workspace/shell";
export const Route = createFileRoute("/_authenticated/app")({ component: WorkspaceShell });
