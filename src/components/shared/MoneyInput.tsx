"use client";

import { useState, useRef } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface MoneyInputProps {
  value: number;
  onChange: (cents: number) => void;
  className?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  placeholder?: string;
}

export function MoneyInput({
  value,
  onChange,
  className,
  disabled,
  id,
  name,
  placeholder = "0,00",
}: MoneyInputProps): React.JSX.Element {
  const [displayValue, setDisplayValue] = useState(
    value > 0 ? (value / 100).toFixed(2).replace(".", ",") : ""
  );
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>): void {
    const raw = e.target.value.replace(/[^\d]/g, "");
    const cents = parseInt(raw || "0", 10);
    const formatted = (cents / 100).toFixed(2).replace(".", ",");
    setDisplayValue(formatted === "0,00" ? "" : formatted);
    onChange(cents);
  }

  function handleBlur(): void {
    if (value > 0) {
      setDisplayValue((value / 100).toFixed(2).replace(".", ","));
    } else {
      setDisplayValue("");
    }
  }

  function handleFocus(): void {
    if (value === 0) setDisplayValue("");
  }

  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
        R$
      </span>
      <Input
        ref={inputRef}
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        value={displayValue}
        onChange={handleChange}
        onBlur={handleBlur}
        onFocus={handleFocus}
        placeholder={placeholder}
        disabled={disabled}
        className={cn("pl-10", className)}
      />
    </div>
  );
}
