import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString: string | undefined | null) {
  if (!dateString) return "N/A";
  return format(new Date(dateString), "MMM dd, yyyy");
}

export function formatDateTime(dateString: string | undefined | null) {
  if (!dateString) return "N/A";
  return format(new Date(dateString), "MMM dd, yyyy HH:mm");
}

export function formatCurrency(amount: number | undefined | null) {
  if (amount === undefined || amount === null) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

export const downloadCSV = async (url: string, filename: string) => {
  try {
    const token = localStorage.getItem("core_inventory_token");
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) throw new Error("Failed to export");
    const text = await res.text();
    const blob = new Blob([text], { type: 'text/csv' });
    const dlUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(dlUrl);
  } catch (err) {
    console.error("Export failed", err);
    alert("Failed to download CSV");
  }
};
