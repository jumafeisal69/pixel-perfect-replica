import {createFileRoute} from '@tanstack/react-router';
import { Finance } from '@/components/workspace/management';
import {pageHead} from '@/lib/seo';
export const Route=createFileRoute('/_authenticated/app/finance')({head:()=>pageHead('Finance — BiasharaPro','Manage your business finance.'),component:Finance});
