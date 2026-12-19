import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import apiClient from "services/apiClient";
import StatusAlert from "components/ui/StatusAlert";
import {
  WEEK_DAYS,
  computeWeekBounds,
  formatDateShort,
} from "utils/ecmsHelpers";
import {
  MdCalendarMonth,
  MdAutoAwesome,
  MdHealthAndSafety,
  MdPeopleAlt,
} from "react-icons/md";

function Schedules() {
  const [schedules, setSchedules] = useState([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState(null);
  const [activeCaregiversCount, setActiveCaregiversCount] = useState(0);
  const [weekBounds, setWeekBounds] = useState(() => computeWeekBounds());
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [alert, setAlert] = useState({ type: "", message: "" });

  const loadScheduleData = useCallback(async () => {
    setLoading(true);
    try {
      const [schedulesRes, caregiversRes] = await Promise.all([
        apiClient.get("/api/schedule/show_all_schedules"),
        apiClient.get("/api/user/show_users/caregiver"),
      ]);

      if (schedulesRes.data?.status) {
        const list = schedulesRes.data.data || [];
        setSchedules(list);
        if (list.length > 0) {
          setSelectedScheduleId((prev) => prev || list[0]._id);
          const latestEnd = new Date(list[0].end_date);
          if (!Number.isNaN(latestEnd.getTime())) {
            latestEnd.setDate(latestEnd.getDate() + 1);
            setWeekBounds(computeWeekBounds(latestEnd));
          }
        }
      } else {
        setAlert({ type: "error", message: "Unable to load schedules." });
      }

      if (caregiversRes.data?.status) {
        const active = (caregiversRes.data.data || []).filter(
          (u) => u.status === "active",
        );
        setActiveCaregiversCount(active.length);
      }
    } catch (err) {
      setAlert({
        type: "error",
        message: err?.response?.data?.msg || "Failed to fetch schedule data.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadScheduleData();
  }, [loadScheduleData]);

  const selectedSchedule = useMemo(
    () =>
      schedules.find((s) => s._id === selectedScheduleId) ||
      schedules[0] ||
      null,
    [schedules, selectedScheduleId],
  );

  const duplicateExists = useMemo(
    () =>
      schedules.some(
        (s) =>
          String(s.week) === String(weekBounds.week) &&
          s.start_date === weekBounds.first,
      ),
    [schedules, weekBounds],
  );

  async function handleGenerateSchedule(e) {
    e.preventDefault();
    if (activeCaregiversCount < 7) {
      setAlert({
        type: "warning",
        message: `Backend rotation requires 7 active caregivers (currently ${activeCaregiversCount} active). Activate more caregivers in the Caregiver Hub first.`,
      });
      return;
    }

    if (duplicateExists) {
      setAlert({
        type: "warning",
        message: `A schedule for Week ${weekBounds.week} starting ${weekBounds.first} already exists. Select another week date.`,
      });
      return;
    }

    setGenerating(true);
    try {
      const res = await apiClient.post("/api/schedule/add_schedule", weekBounds);
      if (res.data?.status && res.data?.data?._id) {
        const created = res.data.data;
        setSchedules((prev) => [created, ...prev]);
        setSelectedScheduleId(created._id);
        setAlert({
          type: "success",
          message: `Week ${created.week} shift roster generated successfully.`,
        });
        const nextBase = new Date(created.end_date);
        if (!Number.isNaN(nextBase.getTime())) {
          nextBase.setDate(nextBase.getDate() + 1);
          setWeekBounds(computeWeekBounds(nextBase));
        }
      } else {
        setAlert({
          type: "warning",
          message:
            res.data?.msg ||
            "Schedule could not be created. Ensure 7 caregivers are active and the week is unique.",
        });
      }
    } catch (err) {
      setAlert({
        type: "error",
        message:
          err?.response?.data?.msg ||
          "Ensure 7 active caregivers exist before generating a rotation.",
      });
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="content" style={{ paddingTop: "1rem" }}>
      <StatusAlert
        type={alert.type}
        message={alert.message}
        onDismiss={() => setAlert({ type: "", message: "" })}
      />

      {/* Readiness Alert when < 7 active caregivers */}
      {!loading && activeCaregiversCount < 7 ? (
        <StatusAlert
          type="warning"
          message={`7-Day Shift Generator requires 7 active caregivers. Currently ${activeCaregiversCount} of 7 caregivers are active.`}
          action={
            <Link
              to="/admin/caregiver"
              className="btn btn-primary"
              style={{ padding: "0.3rem 0.75rem", fontSize: "0.78rem" }}
            >
              Manage Caregivers
            </Link>
          }
        />
      ) : null}

      <div className="aurelia-bento-grid">
        {/* Left: Schedule Generator Card */}
        <div className="aurelia-bento-4">
          <div className="card" style={{ marginBottom: 0, height: "100%" }}>
            <div className="card-header">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
                <h3 style={{ margin: 0, fontSize: "1.1rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <MdAutoAwesome size={20} style={{ color: "#5E8C7B" }} aria-hidden="true" />
                  Generate 7-Day Rotation
                </h3>
                <span
                  className={`aurelia-badge ${
                    activeCaregiversCount >= 7
                      ? "aurelia-badge--valid"
                      : "aurelia-badge--warning"
                  }`}
                >
                  <MdHealthAndSafety size={14} aria-hidden="true" />
                  {activeCaregiversCount} / 7
                </span>
              </div>
              <p style={{ margin: "0.25rem 0 0", fontSize: "0.82rem", color: "#52606D" }}>
                Automatically assigns 5 caregivers per day across 7 consecutive days.
              </p>
            </div>

            <div className="card-body">
              <form onSubmit={handleGenerateSchedule}>
                <div className="form-group">
                  <label htmlFor="sched-date">Select Any Date in Target Week</label>
                  <input
                    id="sched-date"
                    type="date"
                    className="form-control"
                    value={weekBounds.first}
                    onChange={(e) => setWeekBounds(computeWeekBounds(e.target.value))}
                  />
                </div>

                <div className="row">
                  <div className="col-md-6 form-group">
                    <label>Monday (Start)</label>
                    <input
                      type="date"
                      className="form-control"
                      value={weekBounds.first}
                      disabled
                    />
                  </div>
                  <div className="col-md-6 form-group">
                    <label>Sunday (End)</label>
                    <input
                      type="date"
                      className="form-control"
                      value={weekBounds.last}
                      disabled
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Week Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={`Week ${weekBounds.week}`}
                    disabled
                  />
                </div>

                {duplicateExists ? (
                  <div
                    style={{
                      fontSize: "0.8rem",
                      color: "#8c5a12",
                      background: "#fdf6ea",
                      padding: "0.55rem 0.75rem",
                      borderRadius: "8px",
                      marginBottom: "0.85rem",
                      fontWeight: 600,
                    }}
                  >
                    Week {weekBounds.week} ({weekBounds.first}) is already generated.
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="btn btn-primary btn-round"
                  disabled={generating || activeCaregiversCount < 7 || duplicateExists}
                  style={{ width: "100%", padding: "0.75rem 1rem" }}
                >
                  <MdCalendarMonth size={18} aria-hidden="true" />
                  <span>
                    {generating ? "Generating..." : "Generate Weekly Schedule"}
                  </span>
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Right: Scannable 7-Day Calendar Grid */}
        <div className="aurelia-bento-8">
          <div className="card" style={{ marginBottom: 0, height: "100%" }}>
            <div
              className="card-header"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "0.75rem",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "1.1rem" }}>
                  7-Day Caregiver Shift Calendar
                </h3>
                <p style={{ margin: "0.2rem 0 0", fontSize: "0.82rem", color: "#52606D" }}>
                  {selectedSchedule
                    ? `Week ${selectedSchedule.week} • ${formatDateShort(
                        selectedSchedule.start_date,
                      )} to ${formatDateShort(selectedSchedule.end_date)}`
                    : "Select or generate a weekly rotation"}
                </p>
              </div>

              {schedules.length > 0 ? (
                <select
                  className="form-control"
                  style={{ width: "auto", minWidth: "220px" }}
                  value={selectedSchedule?._id || ""}
                  onChange={(e) => setSelectedScheduleId(e.target.value)}
                  aria-label="Select schedule week"
                >
                  {schedules.map((sch) => (
                    <option key={sch._id} value={sch._id}>
                      Week {sch.week} ({sch.start_date} – {sch.end_date})
                    </option>
                  ))}
                </select>
              ) : null}
            </div>

            <div className="card-body">
              {loading ? (
                <p style={{ color: "#52606D", margin: 0 }}>Loading schedules...</p>
              ) : selectedSchedule?.schedule ? (
                <div className="aurelia-calendar-grid">
                  {Object.values(selectedSchedule.schedule).map(
                    (staffList, idx) => {
                      const dayDate = new Date(selectedSchedule.start_date);
                      if (!Number.isNaN(dayDate.getTime())) {
                        dayDate.setDate(dayDate.getDate() + idx);
                      }
                      return (
                        <div key={idx} className="aurelia-day-card">
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              borderBottom: "1px solid var(--color-border-subtle)",
                              paddingBottom: "0.45rem",
                            }}
                          >
                            <strong style={{ color: "#2C4A5E", fontSize: "0.92rem" }}>
                              {WEEK_DAYS[idx] || `Day ${idx + 1}`}
                            </strong>
                            <span style={{ fontSize: "0.74rem", color: "#52606D", fontWeight: 600 }}>
                              {!Number.isNaN(dayDate.getTime())
                                ? formatDateShort(dayDate)
                                : `Shift ${idx + 1}`}
                            </span>
                          </div>

                          <div style={{ display: "grid", gap: "0.4rem" }}>
                            {(staffList || []).map((stf, sIdx) => (
                              <div
                                key={sIdx}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.45rem",
                                  padding: "0.35rem 0.55rem",
                                  borderRadius: "8px",
                                  background: "var(--color-blue-mist)",
                                  fontSize: "0.8rem",
                                  fontWeight: 600,
                                  color: "#2C4A5E",
                                }}
                              >
                                <MdPeopleAlt size={14} aria-hidden="true" />
                                <span>{stf.name}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    },
                  )}
                </div>
              ) : (
                <div
                  style={{
                    padding: "2.5rem 1rem",
                    textAlign: "center",
                    color: "#52606D",
                    background: "var(--color-warm-sand)",
                    borderRadius: "12px",
                  }}
                >
                  No weekly schedules generated yet. Use the rotation generator to
                  publish your first 7-day shift grid.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Schedules;
