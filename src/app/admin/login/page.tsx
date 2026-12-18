"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { ShieldCheck } from "lucide-react";
import { adminLoginAction } from "@/server/actions/auth.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AdminLoginPage() {
  const [state, formAction, pending] = useActionState(adminLoginAction, {});

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-subtle px-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-background p-8 shadow-xs space-y-6">
        <div className="space-y-1.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="pt-2 text-xl font-semibold tracking-tight">
            Admin Console
          </h1>
          <p className="text-xs text-muted-foreground">
            Sign in with an authorized staff account to manage store operations.
          </p>
        </div>

        {state.error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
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
            {pending ? "Verifying..." : "Sign in to Admin"}
          </Button>
        </form>

        <div className="border-t border-border pt-4 text-center">
          <Link
            href="/"
            className="text-xs text-muted-foreground hover:text-foreground hover:underline"
          >
            ← Return to Customer Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
