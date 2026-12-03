import {createFileRoute} from '@tanstack/react-router';
import {Finance} from '@/components/workspace/management';
import {Journal} from '@/components/workspace/journal';
import {pageHead} from '@/lib/seo';
export const Route=createFileRoute('/_authenticated/app/finance')({head:()=>pageHead('Finance — BiasharaPro','Manage expenses, accounts and balanced journal entries.'),component:Page});
function Page(){return <><Finance/><Journal/></>}
