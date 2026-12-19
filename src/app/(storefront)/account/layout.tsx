import Link from "next/link";
import { Bell, Heart, LogOut, MapPin, Package, User } from "lucide-react";
import { requireUser } from "@/server/auth/session";
import { logoutAction } from "@/server/actions/auth.actions";

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser("/login");

  const navItems = [
    { href: "/account", label: "Overview", icon: User },
    { href: "/account/orders", label: "Orders", icon: Package },
    { href: "/account/addresses", label: "Address Book", icon: MapPin },
    { href: "/account/wishlist", label: "Wishlist", icon: Heart },
    { href: "/account/notifications", label: "Notifications", icon: Bell },
    { href: "/account/profile", label: "Profile & Security", icon: User },
  ];

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#c5bcb0] pb-6">
        <div>
          <p className="luxury-eyebrow text-[#6c6052]">Private Client Portal</p>
          <h1 className="mt-1 font-serif text-3xl text-[#13100c]">
            {user.fullName}
          </h1>
          <p className="text-xs text-[#6c6052]">{user.email}</p>
        </div>
        <form
          action={async () => {
            "use server";
            await logoutAction("/");
          }}
        >
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 border border-[#aba093] bg-[#f2efe9] px-4 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#3e3327] transition-colors hover:border-[#13100c] hover:bg-[#13100c] hover:text-[#e7e2db] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </form>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-12">
        <nav className="md:col-span-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2.5 border border-transparent px-3.5 py-2.5 text-xs uppercase tracking-[0.12em] text-[#3e3327] transition-colors hover:border-[#c5bcb0] hover:bg-[#f2efe9] hover:text-[#13100c]"
            >
              <item.icon className="h-4 w-4 stroke-[1.5]" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="md:col-span-9">{children}</div>
      </div>
    </div>
  );
}
