import {createFileRoute} from '@tanstack/react-router';
import { Team } from '@/components/workspace/management';
import {pageHead} from '@/lib/seo';
export const Route=createFileRoute('/_authenticated/app/team')({head:()=>pageHead('Team — BiasharaPro','Manage your business team.'),component:Team});
