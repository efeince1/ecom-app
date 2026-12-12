import Link from "next/link";
import { adminOrdersHref } from "@/lib/admin-order-queries";
import type { AdminUser } from "@/lib/admin-user-queries";
import { formatOrderDate } from "@/lib/orders";
import { formatPrice } from "@/lib/products";

function UserDate({ date }: { date: Date | null }) {
  return date ? <time dateTime={date.toISOString()}>{formatOrderDate(date)}</time> : "–";
}

/** "€47.48", or "€47.48 + £10.00" for a customer who paid in two currencies */
function formatSpent(totalSpent: AdminUser["totalSpent"]) {
  return totalSpent.map(({ amount, currency }) => formatPrice(amount, currency)).join(" + ") || "–";
}

/** Only for users with orders: the link would lead to an empty list */
function ViewOrdersLink({ user }: { user: AdminUser }) {
  if (user.orderCount === 0) return null;

  return (
    <Link
      href={adminOrdersHref({ status: null, needsReview: false, customer: user.auth0Id, page: 1 })}
      className="rounded-sm text-sm font-medium whitespace-nowrap underline underline-offset-4 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      View orders<span className="sr-only"> of {user.email || "this user"}</span>
    </Link>
  );
}

/** A table from md up, one card per user on small screens (CSS shows only one of them) */
export function AdminUserTable({ users }: { users: AdminUser[] }) {
  if (users.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-10 text-center">
        <p className="text-muted-foreground">No users match this search.</p>
      </div>
    );
  }

  return (
    <>
      <ul className="space-y-3 md:hidden">
        {users.map((user) => (
          <li key={user.id} className="space-y-3 rounded-lg border p-4">
            <div>
              <p className="font-medium break-all">{user.email || "No email"}</p>
              {user.name && <p className="text-sm break-words text-muted-foreground">{user.name}</p>}
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Joined</dt>
                <dd><UserDate date={user.createdAt} /></dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Last order</dt>
                <dd><UserDate date={user.lastOrderAt} /></dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Orders</dt>
                <dd className="tabular-nums">{user.orderCount}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Total spent</dt>
                <dd className="font-semibold tabular-nums">{formatSpent(user.totalSpent)}</dd>
              </div>
            </dl>
            <ViewOrdersLink user={user} />
          </li>
        ))}
      </ul>

      {/* relative: keeps the sr-only texts inside the scroll area */}
      <div className="relative hidden overflow-x-auto rounded-lg border md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Users, newest first</caption>
          <thead className="border-b bg-muted/50 text-left">
            <tr>
              <th scope="col" className="p-3 font-medium">Email</th>
              <th scope="col" className="p-3 font-medium">Name</th>
              <th scope="col" className="p-3 font-medium">Joined</th>
              <th scope="col" className="p-3 text-right font-medium">Orders</th>
              <th scope="col" className="p-3 text-right font-medium">Total spent</th>
              <th scope="col" className="p-3 font-medium">Last order</th>
              <th scope="col" className="p-3 font-medium"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b last:border-0">
                <td className="p-3 break-all">{user.email || "No email"}</td>
                <td className="p-3">{user.name || "–"}</td>
                <td className="p-3 whitespace-nowrap"><UserDate date={user.createdAt} /></td>
                <td className="p-3 text-right tabular-nums">{user.orderCount}</td>
                <td className="p-3 text-right whitespace-nowrap tabular-nums">{formatSpent(user.totalSpent)}</td>
                <td className="p-3 whitespace-nowrap"><UserDate date={user.lastOrderAt} /></td>
                <td className="p-3 text-right"><ViewOrdersLink user={user} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
