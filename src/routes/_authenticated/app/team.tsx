import {createFileRoute} from '@tanstack/react-router';
import {Team} from '@/components/workspace/management';
import {CustomRoles} from '@/components/workspace/custom-roles';
import {pageHead} from '@/lib/seo';
export const Route=createFileRoute('/_authenticated/app/team')({head:()=>pageHead('Team and branches — BiasharaPro','Manage branches, employee invitations and custom staff roles.'),component:Page});
function Page(){return <><Team/><CustomRoles/></>}
