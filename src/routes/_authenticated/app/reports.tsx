import {createFileRoute} from '@tanstack/react-router';
import { Reports } from '@/components/workspace/management';
import {pageHead} from '@/lib/seo';
export const Route=createFileRoute('/_authenticated/app/reports')({head:()=>pageHead('Reports — BiasharaPro','Manage your business reports.'),component:Reports});
