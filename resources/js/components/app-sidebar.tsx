import { Link } from '@inertiajs/react';
import {
    Bomb,
    BookOpen,
    CircleDot,
    Dices,
    FolderGit2,
    Gem,
    LayoutGrid,
    Target,
    TrendingUp,
    Zap,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavGames } from '@/components/nav-games';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: dashboard(),
        icon: LayoutGrid,
    },
];

const gameNavItems: NavItem[] = [
    {
        title: 'Dice',
        href: '/games/dice',
        icon: Dices,
    },
    {
        title: 'Crash',
        href: '/games/crash',
        icon: TrendingUp,
    },
    {
        title: 'Mines',
        href: '/games/mines',
        icon: Bomb,
    },
    {
        title: 'Limbo',
        href: '/games/limbo',
        icon: Zap,
    },
    {
        title: 'Keno',
        href: '/games/keno',
        icon: Target,
    },
    {
        title: 'Plinko',
        href: '/games/plinko',
        icon: CircleDot,
    },
    {
        title: 'Roulette',
        href: '/games/roulette',
        icon: Gem,
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'Repository',
        href: 'https://github.com/laravel/react-starter-kit',
        icon: FolderGit2,
    },
    {
        title: 'Documentation',
        href: 'https://laravel.com/docs/starter-kits#react',
        icon: BookOpen,
    },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
                <NavGames items={gameNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
