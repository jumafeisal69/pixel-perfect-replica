import { createFileRoute } from '@tanstack/react-router';
import { Records } from '@/components/workspace/records';
import { pageHead } from '@/lib/seo';
export const Route=createFileRoute('/_authenticated/app/products')({head:()=>pageHead('Products — BiasharaPro','Manage your business products.'),component:Page});
function Page(){return <Records kind="products"/>}
