"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutList, Info, Plus, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { Endpoint, HttpMethod } from "@/lib/types";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuBadge,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarRail,
} from "@/components/ui/sidebar";

const NAV = [{ href: "/", label: "Endpoints", icon: LayoutList }];

const DOT_COLOR: Record<HttpMethod, string> = {
	GET: "bg-sky-500",
	POST: "bg-primary",
	PUT: "bg-amber-500",
	DELETE: "bg-red-500",
};

const RECENT_LIMIT = 8;

export function AppSidebar({ endpoints }: { endpoints: Endpoint[] }) {
	const pathname = usePathname();
	const recent = endpoints.slice(0, RECENT_LIMIT);
	const overflow = endpoints.length - recent.length;

	return (
		<Sidebar collapsible="icon">
			<SidebarHeader>
				<Link
					href="/"
					className="flex items-center gap-2.5 rounded-md px-2 py-1.5 font-mono text-sm font-medium tracking-tight text-foreground group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
				>
					<span className="relative flex size-2 shrink-0">
						<span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:hidden" />
						<span className="relative inline-flex size-2 rounded-full bg-primary" />
					</span>
					<span className="group-data-[collapsible=icon]:hidden">
						Test {""}
						<span className="text-primary">Pulse</span>
					</span>
				</Link>
			</SidebarHeader>

			<SidebarContent>
				<SidebarGroup>
					<SidebarGroupLabel>Navigation</SidebarGroupLabel>
					<SidebarGroupContent>
						<SidebarMenu>
							{NAV.map((item) => {
								const active = pathname === item.href;
								return (
									<SidebarMenuItem key={item.href}>
										<SidebarMenuButton
											isActive={active}
											tooltip={item.label}
											render={<Link href={item.href} />}
										>
											<item.icon />
											<span>{item.label}</span>
										</SidebarMenuButton>
										<SidebarMenuBadge>{endpoints.length}</SidebarMenuBadge>
									</SidebarMenuItem>
								);
							})}
							<SidebarMenuItem>
								<SidebarMenuButton
									isActive={pathname.startsWith("/environments")}
									tooltip="Environments"
									render={<Link href="/environments" />}
								>
									<Globe />
									<span>Environments</span>
								</SidebarMenuButton>
							</SidebarMenuItem>
							<SidebarMenuItem>
								<SidebarMenuButton
									isActive={pathname.startsWith("/about")}
									tooltip="About"
									render={<Link href="/about" />}
								>
									<Info />
									<span>About</span>
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>

				{recent.length > 0 && (
					<SidebarGroup>
						<SidebarGroupLabel>Recent endpoints</SidebarGroupLabel>
						<SidebarGroupContent>
							<SidebarMenu>
								{recent.map((endpoint) => {
									const active = pathname.startsWith(`/endpoints/${endpoint.id}`);
									return (
										<SidebarMenuItem key={endpoint.id}>
											<SidebarMenuButton
												size="sm"
												isActive={active}
												tooltip={endpoint.name}
												render={<Link href={`/endpoints/${endpoint.id}/history`} />}
											>
												<span
													className={cn(
														"size-2 shrink-0 rounded-full",
														DOT_COLOR[endpoint.method],
													)}
												/>
												<span className="truncate">{endpoint.name}</span>
											</SidebarMenuButton>
										</SidebarMenuItem>
									);
								})}
								{overflow > 0 && (
									<SidebarMenuItem>
										<SidebarMenuButton
											size="sm"
											tooltip={`${overflow} more`}
											render={<Link href="/" />}
											className="text-muted-foreground"
										>
											<span className="size-2 shrink-0" />
											<span>+{overflow} more</span>
										</SidebarMenuButton>
									</SidebarMenuItem>
								)}
							</SidebarMenu>
						</SidebarGroupContent>
					</SidebarGroup>
				)}
			</SidebarContent>

			<SidebarFooter>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton
							tooltip="Add endpoint"
							render={<Link href="/endpoints/new" />}
							className="bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary"
						>
							<Plus />
							<span>Add endpoint</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>

			<SidebarRail />
		</Sidebar>
	);
}
