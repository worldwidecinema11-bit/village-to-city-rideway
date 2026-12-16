import { Link } from "@tanstack/react-router";
import { LogOut, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { useCurrency } from "@/hooks/use-currency";
import { CURRENCIES, CURRENCY_SYMBOL, isCurrency } from "@/lib/fare";
import { Logo } from "./Logo";

export function AppHeader() {
  const { user, loading, signOut } = useAuth();
  const { currency, setCurrency } = useCurrency();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-2.5">
        <Link to="/" className="min-w-0" aria-label="Village to City home">
          <Logo />
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <Select
            value={currency}
            onValueChange={(value) => {
              if (isCurrency(value)) setCurrency(value);
            }}
          >
            <SelectTrigger aria-label="Currency" className="h-9 w-[84px] rounded-full bg-card font-semibold">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {CURRENCIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {CURRENCY_SYMBOL[c]} {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="rounded-full" aria-label="Account">
                  <UserRound />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
                  {user.email}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()}>
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild size="sm" className="rounded-full font-semibold" disabled={loading}>
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
