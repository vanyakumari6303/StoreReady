"use client";

import React, { useState } from "react";
import { addReminder, completeReminder } from "@/lib/crm/client-storage";
import { LoyaltyProfile } from "@/lib/crm/types";
import { Calendar, Plus, CheckSquare, Square, BellRing, Clock } from "lucide-react";

interface Props {
  profile: LoyaltyProfile;
  onUpdate: () => void;
}

export default function CustomerReminders({ profile, onUpdate }: Props) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert("Please enter a reminder title.");
      return;
    }
    if (!dueDate) {
      alert("Please select a due date.");
      return;
    }

    setIsSaving(true);
    try {
      addReminder(profile.customerId, title, dueDate);
      setTitle("");
      setDueDate("");
      onUpdate();
      alert("Reminder added successfully!");
    } catch (err) {
      alert("Error adding reminder.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleComplete = (reminderId: string) => {
    try {
      completeReminder(profile.customerId, reminderId);
      onUpdate();
    } catch (err) {
      alert("Error updating reminder.");
    }
  };

  const active = profile.reminders?.filter((r) => !r.completed) || [];
  const completed = profile.reminders?.filter((r) => r.completed) || [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs font-semibold text-zinc-650 dark:text-zinc-350 leading-relaxed">
      {/* Add Reminder Form */}
      <div className="md:col-span-1 p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
        <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
          <BellRing className="w-4 h-4 text-indigo-500 animate-bounce" /> Add Follow-up Task
        </h4>
        <p className="text-[10px] text-zinc-400 font-bold">
          Schedule calls, delivery verification checkups, or wholesale contract reviews.
        </p>

        <form onSubmit={handleAdd} className="space-y-3">
          <div>
            <label className="block text-[10px] uppercase font-black text-zinc-400 mb-1">Task Title</label>
            <input
              type="text"
              placeholder="Verify GST code, Call client..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border rounded-xl bg-zinc-50 dark:bg-zinc-950/20 text-xs font-bold focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-black text-zinc-400 mb-1">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 border rounded-xl bg-zinc-50 dark:bg-zinc-950/20 text-xs font-bold focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full py-2.5 bg-zinc-950 dark:bg-zinc-800 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 hover:bg-zinc-900 transition-all shadow-lg shadow-zinc-950/15"
          >
            <Plus className="w-4 h-4" /> Add Task
          </button>
        </form>
      </div>

      {/* Reminders List Checkbox list */}
      <div className="md:col-span-2 p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="flex justify-between items-center border-b border-zinc-150 dark:border-zinc-800 pb-3">
          <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider">
            CRM Reminder Schedule
          </h4>
          <span className="text-[10px] text-zinc-400 font-bold">
            {active.length} active tasks
          </span>
        </div>

        {profile.reminders?.length === 0 ? (
          <div className="text-center py-12 text-zinc-400">
            <Clock className="w-8 h-8 mx-auto mb-2 text-zinc-300" />
            <p className="text-[10px] uppercase font-black">No follow-ups scheduled</p>
          </div>
        ) : (
          <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
            {/* Active follow-ups */}
            {active.length > 0 && (
              <div className="space-y-2">
                <p className="text-[9px] uppercase font-black text-zinc-400 tracking-wider">Active Follow-ups</p>
                {active.map((rem) => (
                  <div
                    key={rem.id}
                    className="p-3 rounded-xl border border-zinc-150 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/10 flex justify-between items-center hover:bg-zinc-50"
                  >
                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={() => handleToggleComplete(rem.id)}
                        className="text-zinc-400 hover:text-indigo-650"
                        title="Mark Completed"
                      >
                        <Square className="w-4 h-4" />
                      </button>
                      <div>
                        <p className="font-extrabold text-zinc-905 dark:text-zinc-50">{rem.title}</p>
                        <p className="text-[9px] text-zinc-400 font-bold mt-0.5 flex items-center gap-0.5">
                          <Calendar className="w-3.5 h-3.5" /> Due: {new Date(rem.dueDate).toLocaleDateString("en-IN")}
                        </p>
                      </div>
                    </div>
                    <span className="text-[9px] font-black uppercase bg-amber-50 border border-amber-200 text-amber-600 px-2 py-0.5 rounded-md">
                      Pending
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Completed follow-ups */}
            {completed.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <p className="text-[9px] uppercase font-black text-zinc-400 tracking-wider">Completed Tasks</p>
                {completed.map((rem) => (
                  <div
                    key={rem.id}
                    className="p-3 rounded-xl border border-zinc-100 dark:border-zinc-850 bg-white dark:bg-zinc-900 flex justify-between items-center opacity-65"
                  >
                    <div className="flex items-center gap-2.5">
                      <CheckSquare className="w-4 h-4 text-emerald-500" />
                      <div>
                        <p className="font-extrabold text-zinc-650 dark:text-zinc-400 line-through">
                          {rem.title}
                        </p>
                        <p className="text-[9px] text-zinc-400 font-bold mt-0.5 line-through">
                          Completed
                        </p>
                      </div>
                    </div>
                    <span className="text-[9px] font-black uppercase bg-emerald-50 border border-emerald-200 text-emerald-600 px-2 py-0.5 rounded-md">
                      Done
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
