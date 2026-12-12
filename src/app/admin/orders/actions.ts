"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin";
import { nextAdminStatus, ORDER_STATUS_LABELS, ORDER_STATUSES } from "@/lib/orders";
import { prisma } from "@/lib/prisma";
import { isValidObjectId } from "@/lib/products";

export type UpdateOrderStatusState = { ok: boolean; message: string };

const CHANGED_MEANWHILE: UpdateOrderStatusState = {
  ok: false,
  message: "This order was changed in the meantime. Refresh the page.",
};

const updateStatusSchema = z.object({
  orderId: z.string().refine(isValidObjectId),
  nextStatus: z.enum(ORDER_STATUSES),
});

export async function updateOrderStatus(
  _prevState: UpdateOrderStatusState,
  formData: FormData
): Promise<UpdateOrderStatusState> {
  // 1. Only admins: the action is a public endpoint, the admin layout does not protect it
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, message: "You are not allowed to do this." };
  }

  // 2. Validate the form
  const parsed = updateStatusSchema.safeParse({
    orderId: formData.get("orderId"),
    nextStatus: formData.get("nextStatus"),
  });
  if (!parsed.success) {
    return { ok: false, message: "Invalid request." };
  }
  const { orderId, nextStatus } = parsed.data;

  try {
    // 3. The current status comes from the database, never from the form
    const order = await prisma.order.findUnique({ where: { id: orderId }, select: { status: true } });
    if (!order) {
      return { ok: false, message: "Order not found." };
    }

    // 4. Already done, e.g. in another tab that was opened before this one
    if (order.status === nextStatus) {
      return CHANGED_MEANWHILE;
    }

    // 5. Only one step forward: no skipping, and payment statuses belong to Stripe
    if (nextAdminStatus(order.status) !== nextStatus) {
      return { ok: false, message: "This status change is not allowed." };
    }

    // 6. Write only if the status is still the one we checked: a refund webhook may come in
    //    between, and REFUNDED must never be overwritten
    const { count } = await prisma.order.updateMany({
      where: { id: orderId, status: order.status },
      data: { status: nextStatus },
    });
    if (count === 0) {
      return CHANGED_MEANWHILE;
    }
  } catch (error) {
    console.error("Updating the order status failed", error);
    return { ok: false, message: "Could not update the order. Please try again." };
  }

  // 7. The admin and the customer pages that show this status
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);

  return { ok: true, message: `Order marked as ${ORDER_STATUS_LABELS[nextStatus].toLowerCase()}.` };
}
