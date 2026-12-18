"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/components/AuthProvider";
import { listUsers, updateUserStatus } from "@/features/users/services/users";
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
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const searchRef = useRef("");
  const debouncedSearch = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortDirection, setSortDirection] = useState("desc");

  useEffect(() => {
    if (isAuthLoading) return;
    if (user?.role !== "super_admin") {
      router.replace("/dashboard");
      return;
    }

    let active = true;
    listUsers({ page, limit, sortBy, sortDirection, search: debouncedSearch })
      .then((data) => {
        if (!active || searchRef.current !== debouncedSearch) return;
        setUsers(Array.isArray(data?.items) ? data.items : []);
        setTotal(Number(data?.total) || 0);
        setTotalPages(Math.max(1, Number(data?.totalPages) || 1));
        setPage(Math.max(1, Number(data?.page) || 1));
      })
      .catch((err) => {
        if (active && searchRef.current === debouncedSearch) {
          setLoadError(err instanceof Error ? err.message : "Could not load users");
        }
      })
      .finally(() => {
        if (active && searchRef.current === debouncedSearch) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, isAuthLoading, limit, page, reloadKey, router, sortBy, sortDirection, user?.role]);

  function handleRetry() {
    setLoading(true);
    setLoadError(null);
    setReloadKey((current) => current + 1);
  }

  function handleSort(field) {
    setLoading(true);
    setLoadError(null);
    if (sortBy === field) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDirection("asc");
    }
    setPage(1);
  }

  function handleSearchChange(event) {
    searchRef.current = event.target.value;
    setSearch(event.target.value);
    setPage(1);
    setLoading(true);
    setLoadError(null);
  }

  function handlePageChange(nextPage) {
    setPage(Math.min(totalPages, Math.max(1, nextPage)));
    setLoading(true);
    setLoadError(null);
  }

  function handlePageSizeChange(nextLimit) {
    setLimit(nextLimit);
    setPage(1);
    setLoading(true);
    setLoadError(null);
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

    setUpdatingId(account.id);
    setActionError(null);

    try {
      const updatedUser = await updateUserStatus(account.id, isActive);
      setUsers((current) =>
        current.map((item) => (item.id === updatedUser.id ? updatedUser : item)),
      );
      showToast(`${accountName}'s account was ${isActive ? "re-enabled" : "disabled"}.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update account status");
    } finally {
      setUpdatingId(null);
    }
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
                      <span className="itinerary-row-number">{(page - 1) * limit + index + 1}</span>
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
          page={page}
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
