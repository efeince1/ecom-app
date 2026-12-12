"use client";

import { startTransition, useActionState } from "react";
import type { OrderStatus } from "@prisma/client";
import { updateOrderStatus, type UpdateOrderStatusState } from "@/app/admin/orders/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { nextAdminStatus, ORDER_STATUS_LABELS, shortOrderId } from "@/lib/orders";
import { cn } from "@/lib/utils";

const initialState: UpdateOrderStatusState = { ok: false, message: "" };

type OrderStatusFormProps = { orderId: string; status: OrderStatus };

/** One button for the next shipping step. No button when the admin can't change the status. */
export function OrderStatusForm({ orderId, status }: OrderStatusFormProps) {
  const [state, formAction, isPending] = useActionState(updateOrderStatus, initialState);
  const nextStatus = nextAdminStatus(status);

  function handleConfirm() {
    if (!nextStatus) return;

    const formData = new FormData();
    formData.set("orderId", orderId);
    formData.set("nextStatus", nextStatus);
    startTransition(() => formAction(formData));
  }

  const label = nextStatus && `Mark as ${ORDER_STATUS_LABELS[nextStatus].toLowerCase()}`;

  return (
    <div className="space-y-2">
      {label && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button disabled={isPending} className="mr-3">{isPending ? "Saving..." : label}</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {label}: order {shortOrderId(orderId)}?
              </AlertDialogTitle>
              <AlertDialogDescription>
                The customer sees the new status. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirm}>{label}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Always on the page, so the last message stays and is announced after the button is gone.
          No margin while empty: it would push the next button to the right */}
      <p
        aria-live="polite"
        className={cn("mr-3 text-sm empty:mr-0", !state.ok && "text-destructive")}
      >
        {state.message}
      </p>
    </div>
  );
}
