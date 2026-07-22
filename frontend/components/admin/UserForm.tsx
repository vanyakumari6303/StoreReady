"use client";

import React, { useState } from "react";

interface Props {
  onSave: (name: string, email: string, roleId: string) => void;
}

export default function UserForm({ onSave }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("role_cashier");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave(name, email, roleId);
    setName("");
    setEmail("");
  }

  return (
    <form onSubmit={handleSubmit} className="p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-4 font-sans shadow-lg">
      <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50 border-b border-zinc-150 pb-2">Add Platform Member User</h3>
      <div className="space-y-3 text-xs">
        <div>
          <label className="text-zinc-500 block font-semibold mb-1">Full Profile Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg"
          />
        </div>
        <div>
          <label className="text-zinc-500 block font-semibold mb-1">Corporate Email Address</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg"
          />
        </div>
        <div>
          <label className="text-zinc-500 block font-semibold mb-1">RBAC Role ID Assignment</label>
          <select
            value={roleId}
            onChange={(e) => setRoleId(e.target.value)}
            className="w-full px-3 py-2 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-lg"
          >
            <option value="role_cashier">Cashier Billing operator</option>
            <option value="role_auditor">Auditor Reporting reviewer</option>
            <option value="role_admin">System Administrator</option>
          </select>
        </div>
        <button
          type="submit"
          className="w-full py-2 bg-indigo-650 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
        >
          Create user account
        </button>
      </div>
    </form>
  );
}
export { UserForm as UserEntryForm };
