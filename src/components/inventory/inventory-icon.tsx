"use client";

import {
  Package,
  Cpu,
  ShoppingCart,
  Carrot,
  Apple,
  Drumstick,
  Milk,
  ChefHat,
  Pill,
  Sofa,
  Bed,
  Utensils,
  Gamepad2,
  Shirt,
  Cable,
  SprayCan,
  Sparkles,
  Wrench,
  Book,
} from "lucide-react";

export const inventoryIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Package,
  Cpu,
  ShoppingCart,
  Carrot,
  Apple,
  Drumstick,
  Milk,
  ChefHat,
  Pill,
  Sofa,
  Bed,
  Utensils,
  Gamepad2,
  Shirt,
  Cable,
  SprayCan,
  Sparkles,
  Wrench,
  Book,
};

export function InventoryIcon({
  name,
  className,
}: {
  name?: string | null;
  className?: string;
}) {
  const Icon = (name && inventoryIconMap[name]) || Package;
  return <Icon className={className} />;
}
