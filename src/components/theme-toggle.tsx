"use client"

import { useTheme } from "next-themes"
import { Monitor, Moon, Sun } from "lucide-react"

import {
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"

export function ThemeMenuItems() {
  const { theme, setTheme } = useTheme()

  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">
        Theme
      </DropdownMenuLabel>
      <DropdownMenuItem
        render={
          <button
            type="button"
            onClick={() => setTheme("light")}
            className="w-full"
          />
        }
        data-active={theme === "light"}
      >
        <Sun className="size-4" />
        Light
      </DropdownMenuItem>
      <DropdownMenuItem
        render={
          <button
            type="button"
            onClick={() => setTheme("dark")}
            className="w-full"
          />
        }
        data-active={theme === "dark"}
      >
        <Moon className="size-4" />
        Dark
      </DropdownMenuItem>
      <DropdownMenuItem
        render={
          <button
            type="button"
            onClick={() => setTheme("system")}
            className="w-full"
          />
        }
        data-active={theme === "system"}
      >
        <Monitor className="size-4" />
        System
      </DropdownMenuItem>
    </>
  )
}
