"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/components/AuthProvider";
import { useUpdateUserStatus, useUsers } from "@/features/users/hooks/useUsers";
import { useToast } from "@/components/common/ToastProvider";
import { useConfirmation } from "@/components/common/ConfirmationProvider";
import { useDebounce } from "@/hooks/useDebounce";
import SortableTableHeader from "@/components/common/SortableTableHeader";
import TablePagination from "@/components/common/TablePagination";

export default function UsersPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { showToast } = useToast();
  const { confirm } = useConfirmation();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDirection, setSortDirection] = useState("desc");
  const usersQuery = useUsers(
    { page, limit, sortBy, sortDirection, search: debouncedSearch },
    { enabled: !isAuthLoading && user?.role === "super_admin" },
  );
  const statusMutation = useUpdateUserStatus();
  const users = Array.isArray(usersQuery.data?.items) ? usersQuery.data.items : [];
  const currentPage = Math.max(1, Number(usersQuery.data?.page) || page);
  const total = Number(usersQuery.data?.total) || 0;
  const totalPages = Math.max(1, Number(usersQuery.data?.totalPages) || 1);
  const loading = usersQuery.isLoading;
  const loadError = usersQuery.error instanceof Error
    ? usersQuery.error.message
    : usersQuery.error ? "Could not load users" : null;
  const actionError = statusMutation.error instanceof Error
    ? statusMutation.error.message
    : statusMutation.error ? "Could not update account status" : null;
  const updatingId = statusMutation.isPending ? statusMutation.variables?.id : null;

  useEffect(() => {
    if (isAuthLoading) return;
    if (user?.role !== "super_admin") {
      router.replace("/dashboard");
    }
  }, [isAuthLoading, router, user?.role]);

  function handleRetry() {
    usersQuery.refetch();
  }

  function handleSort(field) {
    if (sortBy === field) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDirection("asc");
    }
    setPage(1);
  }

  function handleSearchChange(event) {
    setSearch(event.target.value);
    setPage(1);
  }

  function handlePageChange(nextPage) {
    setPage(Math.min(totalPages, Math.max(1, nextPage)));
  }

  function handlePageSizeChange(nextLimit) {
    setLimit(nextLimit);
    setPage(1);
  }

  async function handleStatusChange(account) {
    const isActive = !account.isActive;
    const accountName = account.name || account.email;
    const confirmed = await confirm({
      title: isActive ? "Re-enable this account?" : "Disable this account?",
      message: isActive
        ? `${accountName} will be able to sign in again.`
        : `${accountName} will no longer be able to sign in until the account is re-enabled.`,
      confirmLabel: isActive ? "Re-enable account" : "Disable account",
      tone: isActive ? "primary" : "danger",
    })
    if (!confirmed) return

    statusMutation.reset();
    statusMutation.mutate(
      { id: account.id, isActive },
      { onSuccess: () => showToast(`${accountName}'s account was ${isActive ? "re-enabled" : "disabled"}.`) },
    );
  }

  if (isAuthLoading || user?.role !== "super_admin") {
    return (
      <main className="p-3 p-md-4" aria-live="polite">
        <p className="text-muted mb-0">Loading...</p>
      </main>
    );
  }

  return (
    <main className="itinerary-page p-3 p-md-4">
      <div className="itinerary-page-heading users-page-heading">
        <div>
          <p className="itinerary-page-kicker">Account management</p>
          <h1>Users</h1>
        </div>
        <div className="users-search">
          <label htmlFor="users-search" className="visually-hidden">Search by name or email</label>
          <input
            id="users-search"
            type="search"
            className="form-control"
            placeholder="Search name or email"
            value={search}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      {actionError ? <div className="alert alert-danger" role="alert">{actionError}</div> : null}

      {loading ? (
        <p role="status" className="text-muted">Loading users...</p>
      ) : loadError ? (
        <div className="alert alert-danger" role="alert">
          <p className="mb-2">{loadError}</p>
          <button
            type="button"
            className="btn btn-sm btn-outline-danger"
            onClick={handleRetry}
          >
            Try again
          </button>
        </div>
      ) : users.length === 0 ? (
        <p className="text-muted mb-0">{debouncedSearch ? "No users match your search." : "No users found."}</p>
      ) : (
        <div className="itinerary-table-card">
          <div className="itinerary-table-scroll">
            <table className="table itinerary-table users-table align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col" className="itinerary-number-column">#</th>
                  <th scope="col">
                    <SortableTableHeader field="name" sortBy={sortBy} sortDirection={sortDirection} onSort={handleSort}>
                      Name
                    </SortableTableHeader>
                  </th>
                  <th scope="col">
                    <SortableTableHeader field="email" sortBy={sortBy} sortDirection={sortDirection} onSort={handleSort}>
                      Email
                    </SortableTableHeader>
                  </th>
                  <th scope="col">Role</th>
                  <th scope="col" className="text-center">Created itineraries</th>
                  <th scope="col" className="text-center">Shared itineraries</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <SortableTableHeader field="createdAt" sortBy={sortBy} sortDirection={sortDirection} onSort={handleSort}>
                      Joined
                    </SortableTableHeader>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((account, index) => (
                  <tr key={account.id}>
                    <td className="itinerary-number-column">
                      <span className="itinerary-row-number">{(currentPage - 1) * limit + index + 1}</span>
                    </td>
                    <td>
                      <div className="itinerary-user">
                        <strong>{account.name || "—"}</strong>
                      </div>
                    </td>
                    <td className="text-break">{account.email}</td>
                    <td>
                      <span className="itinerary-access-badge">
                        {account.role === "super_admin" ? "Super Admin" : "User"}
                      </span>
                    </td>
                    <td className="text-center">{account.createdItinerariesCount}</td>
                    <td className="text-center">{account.sharedItinerariesCount}</td>
                    <td>
                      <div className="form-check form-switch mb-0">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          role="switch"
                          id={`user-status-${account.id}`}
                          checked={account.isActive}
                          onChange={() => handleStatusChange(account)}
                          disabled={updatingId !== null}
                          aria-label={`${account.isActive ? "Disable" : "Re-enable"} account for ${account.name || account.email}`}
                        />
                      </div>
                    </td>
                    <td>
                      <span className="itinerary-date">
                        {account.createdAt ? new Date(account.createdAt).toLocaleDateString() : "—"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && !loadError && total > 0 ? (
        <TablePagination
          idPrefix="users"
          page={currentPage}
          limit={limit}
          total={total}
          totalPages={totalPages}
          itemLabel="users"
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      ) : null}
    </main>
  );
}
