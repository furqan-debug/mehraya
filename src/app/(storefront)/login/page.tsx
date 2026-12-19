"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { loginAction } from "@/server/actions/auth.actions";
import { MehrayaMonogram } from "@/components/shared/mehraya-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, {});

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="border border-[#c5bcb0] bg-[#f2efe9] p-8 space-y-6">
        <div className="text-center space-y-2">
          <MehrayaMonogram className="mx-auto h-8 w-auto text-[#13100c]" />
          <h1 className="pt-1 font-serif text-2xl text-[#13100c]">
            Client Sign In
          </h1>
          <p className="text-xs text-[#6c6052]">
            Access your Mehraya order history, saved addresses, and wishlist.
          </p>
        </div>

        {state.error && (
          <div className="border border-destructive/30 bg-[#f3e4e2] px-3 py-2 text-xs text-destructive">
            {state.error}
          </div>
        )}

        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              placeholder="client@example.pk"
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
            {pending ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <p className="text-center text-xs text-[#6c6052]">
          New to Mehraya?{" "}
          <Link
            href="/register"
            className="font-medium text-[#13100c] underline underline-offset-4"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
