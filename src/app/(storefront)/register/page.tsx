"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { registerAction } from "@/server/actions/auth.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(registerAction, {});

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-xl border border-border p-7 space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Create Account
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Save addresses, track orders, and manage your wishlist.
          </p>
        </div>

        {state.error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {state.error}
          </div>
        )}

        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="fullName">Full Name</Label>
            <Input
              id="fullName"
              name="fullName"
              required
              placeholder="Ayesha Khan"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              placeholder="you@example.pk"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="phone">Pakistani Mobile Number</Label>
            <Input
              id="phone"
              name="phone"
              placeholder="0300-1234567"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Password (min 8 characters)</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              placeholder="••••••••"
            />
          </div>
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Creating Account..." : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-foreground underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
