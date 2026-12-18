"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/components/AuthProvider";
import { listUsers, updateUserStatus } from "@/features/users/services/users";

export default function UsersPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (isAuthLoading) return;
    if (user?.role !== "super_admin") {
      router.replace("/dashboard");
      return;
    }

    let active = true;
    listUsers()
      .then((records) => {
        if (active) setUsers(records);
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Could not load users");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthLoading, reloadKey, router, user?.role]);

  function handleRetry() {
    setLoading(true);
    setLoadError(null);
    setReloadKey((current) => current + 1);
  }

  async function handleStatusChange(account) {
    const isActive = !account.isActive;
    const accountName = account.name || account.email;
    const confirmation = isActive
      ? `Re-enable ${accountName}'s account?`
      : `Disable ${accountName}'s account? They will no longer be able to sign in.`;

    if (!window.confirm(confirmation)) return;

    setUpdatingId(account.id);
    setActionError(null);
    setFeedback(null);

    try {
      const updatedUser = await updateUserStatus(account.id, isActive);
      setUsers((current) =>
        current.map((item) => (item.id === updatedUser.id ? updatedUser : item)),
      );
      setFeedback(`${accountName}'s account was ${isActive ? "re-enabled" : "disabled"}.`);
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
    <main className="p-3 p-md-4">
      <div className="mb-4">
        <h1 className="h3 mb-1">Users</h1>
        <p className="text-muted mb-0">Manage account access for all users.</p>
      </div>

      {feedback ? <div className="alert alert-success" role="status">{feedback}</div> : null}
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
        <p className="text-muted">No users found.</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-striped table-hover align-middle">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Role</th>
                <th scope="col">Status</th>
                <th scope="col">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((account, index) => (
                  <tr key={account.id}>
                    <td>{index + 1}</td>
                    <td>{account.name || "—"}</td>
                    <td className="text-break">{account.email}</td>
                    <td>{account.role === "super_admin" ? "Super Admin" : "User"}</td>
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
                    <td>{account.createdAt ? new Date(account.createdAt).toLocaleDateString() : "—"}</td>
                  </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
