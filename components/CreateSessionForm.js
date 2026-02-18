"use client";

import React, { useState } from "react";

const CreateSessionForm = ({ onCreateSession, onCancel }) => {
  const [formData, setFormData] = useState({
    title: "",
    hours: 1,
    minutes: 0,
    deadline: "",
    label: "Study", // Default
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  /* Get current date-time string for min attribute in datetime-local input */
  const getCurrentDateTime = () => {
    const now = new Date();
    // Format: YYYY-MM-DDTHH:MM
    return now.toISOString().slice(0, 16);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validate Deadline
    if (formData.deadline) {
        const selectedDate = new Date(formData.deadline);
        const now = new Date();
        if (selectedDate <= now) {
            alert("Please select a time in the future for the deadline.");
            return;
        }
    }

    const totalHours = (Number(formData.hours) || 0) + (Number(formData.minutes) || 0) / 60;
    
    if (totalHours <= 0) {
        alert("Please enter a valid duration.");
        return;
    }

    onCreateSession({
        ...formData,
        targetHours: totalHours,
        maxInspection: true // Always true now
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-6 backdrop-blur-md rounded-2xl shadow-xl space-y-7 w-full max-w-md mx-auto"
    >
      <h2 className="text-2xl font-bold text-white pb-8">New Session</h2>

      {/* Title */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1">
          Session Title
        </label>
        <input
          type="text"
          name="title"
          value={formData.title}
          onChange={handleChange}
          required
          placeholder="Study Session"
          className="w-full bg-neutral-800/80 text-white rounded px-3 py-2  focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder:text-neutral-700"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Target Duration (Hours & Minutes) */}
        <div className="col-span-1">
            <label className="block text-sm font-medium text-gray-400 mb-1">
                Duration
            </label>
            <div className="flex gap-2">
                <div className="relative flex-1">
                    <input
                        type="number"
                        name="hours"
                        min="0"
                        max="24"
                        value={formData.hours}
                        onChange={handleChange}
                        required
                        placeholder="Hr"
                        className="w-full bg-neutral-800/80 text-white rounded px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder:text-neutral-700 text-center"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500 pointer-events-none">h</span>
                </div>
                <div className="relative flex-1">
                    <input
                        type="number"
                        name="minutes"
                        min="0"
                        max="59"
                        value={formData.minutes}
                        onChange={handleChange}
                        required
                        placeholder="Min"
                        className="w-full bg-neutral-800/80 text-white rounded px-3 py-2 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder:text-neutral-700 text-center"
                    />
                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-gray-500 pointer-events-none">m</span>
                </div>
            </div>
        </div>

        {/* Label */}
        <div className="col-span-1">
          <label className="block text-sm font-medium text-gray-400 mb-1">
            Label
          </label>
          <select
            name="label"
            value={formData.label}
            onChange={handleChange}
            className="w-full bg-neutral-800/80 text-white rounded px-2 py-2  focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder:text-neutral-700"
          >
            <option value="Study">Study</option>
            <option value="Work">Work</option>
            <option value="Other">Other</option>
          </select>
        </div>
      </div>

      {/* Deadline (Optional) */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1">
          Deadline (Optional)
        </label>
        <input
          type="datetime-local"
          name="deadline"
          min={getCurrentDateTime()}
          value={formData.deadline}
          onChange={handleChange}
          className="w-full bg-neutral-800/80 text-white rounded px-3 py-2  focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder:text-neutral-700"
        />
      </div>

      {/* Actions */}
      <div className="flex gap-4 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-3 px-4 bg-transparent border border-gray-600 text-gray-300 rounded hover:bg-neutral-800 transition-colors font-medium"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="flex-1 py-3 px-4 bg-white text-black rounded hover:bg-neutral-400 transition-colors font-bold"
        >
          Start Session
        </button>
      </div>
    </form>
  );
};

export default CreateSessionForm;
