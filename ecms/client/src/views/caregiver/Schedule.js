import React, { useState, useEffect, useMemo } from "react";
import apiClient from "services/apiClient";
import { useAuth } from "contexts/AuthContext";
import StatusAlert from "components/ui/StatusAlert";
import { WEEK_DAYS, formatDateShort } from "utils/ecmsHelpers";
import { MdCalendarMonth, MdCheckCircle, MdPeopleAlt } from "react-icons/md";

function CaregiverSchedule() {
  const { userDetail } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [myShiftsOnly, setMyShiftsOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let mounted = true;
    async function fetchSchedules() {
      setLoading(true);
      try {
        const res = await apiClient.get("/api/schedule/show_all_schedules");
        if (!mounted) return;
        if (res.data?.status) {
          const list = res.data.data || [];
          setSchedules(list);
          const now = new Date();
          const currentWeek = list.find((s) => {
            if (!s.start_date || !s.end_date) return false;
            const start = new Date(s.start_date);
            const end = new Date(s.end_date);
            end.setHours(23, 59, 59, 999);
            return now >= start && now <= end;
          });
          setSelectedId((currentWeek || list[0])?._id || null);
        } else {
          setErrorMsg("Unable to load weekly shift schedules.");
        }
      } catch (err) {
        if (mounted) {
          setErrorMsg(
            err?.response?.data?.msg || "Error loading shift schedules.",
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchSchedules();
    return () => {
      mounted = false;
    };
  }, []);

  const activeSchedule = useMemo(
    () => schedules.find((s) => s._id === selectedId) || schedules[0] || null,
    [schedules, selectedId],
  );

  const myEmail = (userDetail?.email || "").toLowerCase();

  const myShiftDaysCount = useMemo(() => {
    if (!activeSchedule?.schedule || !myEmail) return 0;
    return Object.values(activeSchedule.schedule).filter((list) =>
      (list || []).some((stf) => (stf.email || "").toLowerCase() === myEmail),
    ).length;
  }, [activeSchedule, myEmail]);

  return (
    <div className="card" style={{ marginBottom: 0 }}>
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
          <h3
            style={{
              margin: 0,
              fontSize: "1.15rem",
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
            }}
          >
            <MdCalendarMonth size={21} style={{ color: "#4A7C9B" }} aria-hidden="true" />
            Current Week Shift Roster
          </h3>
          <p style={{ margin: "0.2rem 0 0", fontSize: "0.84rem", color: "#52606D" }}>
            {activeSchedule
              ? `Week ${activeSchedule.week} • ${formatDateShort(
                  activeSchedule.start_date,
                )} – ${formatDateShort(activeSchedule.end_date)} • You are assigned to ${myShiftDaysCount} day(s)`
              : "No shift rotation published yet"}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className={`aurelia-tab-btn ${myShiftsOnly ? "is-active" : ""}`}
            onClick={() => setMyShiftsOnly((prev) => !prev)}
            style={{
              border: "1px solid var(--color-border-subtle)",
              background: myShiftsOnly ? "#EDF4F1" : "#FFFFFF",
              color: myShiftsOnly ? "#3A5A4E" : "#2C4A5E",
            }}
          >
            <MdCheckCircle size={16} aria-hidden="true" />
            <span>{myShiftsOnly ? "Showing My Shifts" : "Highlight / Filter Mine"}</span>
          </button>

          {schedules.length > 1 ? (
            <select
              className="form-control"
              style={{ width: "auto", minWidth: "200px" }}
              value={activeSchedule?._id || ""}
              onChange={(e) => setSelectedId(e.target.value)}
              aria-label="Select schedule week"
            >
              {schedules.map((sch) => (
                <option key={sch._id} value={sch._id}>
                  Week {sch.week} ({sch.start_date})
                </option>
              ))}
            </select>
          ) : null}
        </div>
      </div>

      <div className="card-body">
        <StatusAlert
          type="error"
          message={errorMsg}
          onDismiss={() => setErrorMsg("")}
        />

        {loading ? (
          <p style={{ margin: 0, color: "#52606D" }}>Loading weekly roster...</p>
        ) : activeSchedule?.schedule ? (
          <div className="aurelia-calendar-grid">
            {Object.values(activeSchedule.schedule).map((staffList, idx) => {
              const isAssigned = (staffList || []).some(
                (stf) => (stf.email || "").toLowerCase() === myEmail,
              );
              if (myShiftsOnly && !isAssigned) return null;

              return (
                <div
                  key={idx}
                  className="aurelia-day-card"
                  style={{
                    borderColor: isAssigned ? "#5E8C7B" : undefined,
                    background: isAssigned
                      ? "rgba(237, 244, 241, 0.92)"
                      : undefined,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      borderBottom: "1px solid var(--color-border-subtle)",
                      paddingBottom: "0.4rem",
                    }}
                  >
                    <strong style={{ color: "#2C4A5E", fontSize: "0.92rem" }}>
                      {WEEK_DAYS[idx] || `Day ${idx + 1}`}
                    </strong>
                    {isAssigned ? (
                      <span
                        className="aurelia-badge aurelia-badge--valid"
                        style={{ fontSize: "0.7rem", padding: "0.15rem 0.5rem" }}
                      >
                        On Duty
                      </span>
                    ) : null}
                  </div>

                  <div style={{ display: "grid", gap: "0.35rem" }}>
                    {(staffList || []).map((stf, sIdx) => {
                      const isMe = (stf.email || "").toLowerCase() === myEmail;
                      return (
                        <div
                          key={sIdx}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.4rem",
                            padding: "0.32rem 0.55rem",
                            borderRadius: "8px",
                            background: isMe ? "#5E8C7B" : "var(--color-blue-mist)",
                            color: isMe ? "#FFFFFF" : "#2C4A5E",
                            fontSize: "0.8rem",
                            fontWeight: isMe ? 700 : 600,
                          }}
                        >
                          <MdPeopleAlt size={14} aria-hidden="true" />
                          <span>
                            {stf.name}
                            {isMe ? " (You)" : ""}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            style={{
              padding: "2rem 1rem",
              textAlign: "center",
              color: "#52606D",
              background: "var(--color-warm-sand)",
              borderRadius: "12px",
            }}
          >
            No schedule generated for this week yet.
          </div>
        )}
      </div>
    </div>
  );
}

export default CaregiverSchedule;
