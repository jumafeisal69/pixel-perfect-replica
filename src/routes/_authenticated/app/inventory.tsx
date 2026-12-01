import {createFileRoute} from '@tanstack/react-router';
import { Inventory } from '@/components/workspace/operations';
import {pageHead} from '@/lib/seo';
export const Route=createFileRoute('/_authenticated/app/inventory')({head:()=>pageHead('Inventory — BiasharaPro','Manage real business transactions.'),component:Inventory});
