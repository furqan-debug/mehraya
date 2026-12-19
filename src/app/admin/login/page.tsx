"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { adminLoginAction } from "@/server/actions/auth.actions";
import { MehrayaMonogram, MehrayaWordmark } from "@/components/shared/mehraya-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AdminLoginPage() {
  const [state, formAction, pending] = useActionState(adminLoginAction, {});

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#13100c] px-4 py-12">
      <div className="w-full max-w-md border border-[#3e3327] bg-[#e7e2db] p-8 sm:p-10 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <MehrayaMonogram className="mx-auto h-9 w-auto text-[#13100c]" />
          <MehrayaWordmark className="mx-auto h-6 w-auto text-[#13100c]" />
          <p className="luxury-eyebrow pt-1 text-[#6c6052]">
            Maison Administration Console
          </p>
          <p className="text-xs text-[#6c6052]">
            Sign in with an authorized staff account to manage operations.
          </p>
        </div>

        {state.error && (
          <div className="border border-destructive/30 bg-[#f3e4e2] px-3 py-2 text-xs text-destructive">
            {state.error}
          </div>
        )}

        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Staff Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              placeholder="admin@storefront.example.pk"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              placeholder="••••••••"
            />
          </div>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Verifying..." : "Enter Admin Console"}
          </Button>
        </form>

        <div className="border-t border-[#c5bcb0] pt-4 text-center">
          <Link
            href="/"
            className="text-[11px] uppercase tracking-[0.16em] text-[#6c6052] hover:text-[#13100c]"
          >
            ← Return to Mehraya Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
