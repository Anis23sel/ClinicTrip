"use client";

import { useEffect, useState, useRef } from "react";
import { Send, MessageSquare, Calendar, Info, DollarSign, Stethoscope, Paperclip } from "lucide-react";
import { createClient } from "@/app/utils/supabase/client";
import BookingInquiryModal from "@/app/components/booking/BookingInquiryModal"; 
import { maskContactInformation } from "@/app/utils/maskContactInformation";
import { formatMessageTimestamp } from "@/app/utils/formatMessageTimestamp";
import { MessagesPanelSkeleton } from "@/app/components/dashboard/DashboardSkeletons";

const supabase = createClient();

type RequestStatus =
  | "Request submitted"
  | "Under review"
  | "Confirmation required"
  | "Case declined"
  | "Confirmed";

const requestStatusColors: Record<RequestStatus, string> = {
  "Request submitted": "bg-blush-terracotta/60 text-deep-clay-brown",
  "Under review": "bg-blush-terracotta/35 text-burnt-sienna",
  "Confirmation required": "bg-blush-terracotta/60 text-deep-clay-brown",
  "Case declined": "bg-accent text-muted-foreground",
  Confirmed: "bg-primary text-primary-foreground",
};

function getRequestStatusPriority(status: RequestStatus) {
  if (status === "Confirmed") return 0;
  if (status === "Under review") return 1;
  if (status === "Confirmation required") return 2;
  if (status === "Request submitted") return 3;
  return 4;
}

function sortRequestsByStatusAndActivity<T extends { status: RequestStatus; lastMessageAt: string }>(first: T, second: T) {
  const statusDifference =
    getRequestStatusPriority(first.status) -
    getRequestStatusPriority(second.status);
  if (statusDifference !== 0) return statusDifference;
  return new Date(second.lastMessageAt).getTime() - new Date(first.lastMessageAt).getTime();
}

type RequestItem = {
  id: string;
  clinicName: string;
  procedure: string;
  clinicId: string;
  startDate: string;
  endDate: string;
  price: number | null;
  treatmentDays: number;
  status: RequestStatus;
  doctor: string;
  hasUnread: boolean;
  lastMessageAt: string;
};

type Message = {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
  is_read?: boolean;
};

interface PatientMessagesProps {
  initialRequestId?: string | null;
}

export default function PatientMessages({ initialRequestId }: PatientMessagesProps) {
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  
  const [showDetails, setShowDetails] = useState(true);
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);

  // Refs to keep track of the current selected request and user ID for real-time updates
const selectedRequestIdRef = useRef(selectedRequestId);
  const currentUserIdRef = useRef(currentUserId);

  useEffect(() => {
    selectedRequestIdRef.current = selectedRequestId;
    currentUserIdRef.current = currentUserId;
  }, [selectedRequestId, currentUserId]);

  // Ref to scroll to the bottom of the messages list when a new message is added
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  // Mark all messages as read for the selected request
  const markMessagesAsRead = async (requestId: string, userId: string) => {
    if (!requestId || !userId) return;

    await supabase
      .from("messages")
      .update({ is_read: true })
      .eq("request_id", requestId)
      .eq("receiver_id", userId)
      .eq("is_read", false);

    setRequests((prev) =>
      prev.map((req) => (req.id === requestId ? { ...req, hasUnread: false } : req))
    );
  };

  // 1. Fetch user and requests, sorted by latest message
  useEffect(() => {
    const fetchRequests = async () => {
      setLoading(true);
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setLoading(false);
        return;
      }
      setCurrentUserId(user.id);

      const { data: profileRow, error: profError } = await supabase
        .from("profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (profError || !profileRow) {
        setLoading(false);
        return;
      }

      const { data: patient, error: patError } = await supabase
        .from("patients")
        .select("id")
        .eq("profile_id", profileRow.id)
        .single();

      if (patError || !patient) {
        setLoading(false);
        return;
      }

      const { data: reqs, error: reqError } = await supabase
        .from("Patient_request")
        .select("id, id_clinic, procedure, start_date, end_date, final_start_date, final_end_date, price, treatment_days, inquiry_completed, clinic_decision, cancelled_at, doctor_id, created_at")
        .eq("id_patient", patient.id);

      if (reqError || !reqs) {
        setLoading(false);
        return;
      }

      if (reqs.length > 0) {
        const { data: messagesData } = await supabase
          .from("messages")
          .select("request_id, receiver_id, sender_id, is_read, created_at");

        const activeRequestIds = new Set((messagesData || []).map((m) => m.request_id));

        const unreadRequestIds = new Set(
          (messagesData || [])
            .filter((m) => m.receiver_id === user.id && m.is_read === false)
            .map((m) => m.request_id)
        );

        const filteredReqs = reqs.filter(
          (r) => activeRequestIds.has(r.id) || (initialRequestId && r.id === initialRequestId)
        );

        const formattedReqs = await Promise.all(
          filteredReqs.map(async (r) => {
            const { data: clinic } = await supabase
              .from("clinics")
              .select("clinic_name")
              .eq("id", r.id_clinic)
              .single();

            const { data: doctor } = r.doctor_id
              ? await supabase
                  .from("doctors")
                  .select("first_name, last_name")
                  .eq("id", r.doctor_id)
                  .maybeSingle()
              : { data: null };

            const reqMessages = (messagesData || []).filter((m) => m.request_id === r.id);
            let latestTime = r.created_at || new Date().toISOString();

            if (reqMessages.length > 0) {
              reqMessages.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
              latestTime = reqMessages[0].created_at;
            }

            const status: RequestStatus = r.cancelled_at
              ? "Case declined"
              : r.clinic_decision && r.final_start_date && r.final_end_date
                ? "Confirmed"
                : r.final_start_date && r.final_end_date
                  ? "Under review"
                : r.clinic_decision
                  ? "Confirmation required"
                  : r.inquiry_completed
                    ? "Under review"
                    : "Request submitted";

            return {
              id: String(r.id),
              clinicName: clinic?.clinic_name || "Clinic",
              procedure: r.procedure || "Consultation",
              clinicId: String(r.id_clinic),
              startDate: r.start_date || "Not specified",
              endDate: r.end_date || "Not specified",
              price: r.price !== null ? Number(r.price) : null,
              treatmentDays: Number(r.treatment_days ?? 0),
              status,
              doctor: doctor
                ? `${doctor.first_name || ""} ${doctor.last_name || ""}`.trim() || "Assigned Doctor"
                : "Not assigned",
              hasUnread: unreadRequestIds.has(r.id),
              lastMessageAt: latestTime,
            };
          })
        );

        formattedReqs.sort(sortRequestsByStatusAndActivity);
        
        setRequests(formattedReqs);
        
        if (initialRequestId && formattedReqs.some((r) => r.id === initialRequestId)) {
          setSelectedRequestId(initialRequestId);
        } else if (formattedReqs.length > 0) {
          setSelectedRequestId(formattedReqs[0].id);
        }
      }
      setLoading(false);
    };

    fetchRequests();
  }, [initialRequestId]);

  // 2. Fetch messages for the selected request and set up real-time updates
  useEffect(() => {
    if (!currentUserId) return;

    const fetchMessages = async () => {
      if (!selectedRequestId) return;
      const { data } = await supabase
        .from("messages")
        .select("id, sender_id, content, created_at, is_read")
        .eq("request_id", selectedRequestId)
        .order("created_at", { ascending: true });

      if (data) {
        setMessages(data);
        setTimeout(() => scrollToBottom(), 100);
      }

      await markMessagesAsRead(selectedRequestId, currentUserId);
    };

    fetchMessages();

    // Set up real-time subscription to listen for new messages
    const channel = supabase
      .channel(`patient-messages-global-${currentUserId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        async (payload) => {
          const newMsg = payload.new as Message & { request_id: string };
          const activeId = selectedRequestIdRef.current;
          const userId = currentUserIdRef.current;

          // Only update messages if the new message belongs to the currently selected request and is not sent by the current user
          if (String(newMsg.request_id) === String(activeId)) {
            if (newMsg.sender_id !== userId) {
              setMessages((prev) => {
                if (prev.some((m) => m.id === newMsg.id)) return prev;
                return [...prev, newMsg];
              });
              setTimeout(() => scrollToBottom(), 50);

              // Mark the new message as read if it was sent by the clinic and the patient is viewing it
              await supabase
                .from("messages")
                .update({ is_read: true })
                .eq("id", newMsg.id);
            }
          }

          // Update the requests list to reflect the latest message timestamp and unread status
          setRequests((prev) => {
            const updated = prev.map((r) => {
              if (r.id === String(newMsg.request_id)) {
                return {
                  ...r,
                  lastMessageAt: newMsg.created_at,
                  hasUnread: r.id === activeId ? false : newMsg.sender_id !== userId,
                };
              }
              return r;
            });
            updated.sort(sortRequestsByStatusAndActivity);
            return updated;
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedRequestId, currentUserId]);

  // 3. Handle sending a new message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedRequestId || !currentUserId) return;

    const currentReq = requests.find((r) => r.id === selectedRequestId);
    if (!currentReq) return;
    const maskedContent = maskContactInformation(newMessage.trim());

    // Fetch the clinic's profile to get the receiver's user ID
    const { data: clinicData } = await supabase
      .from("clinics")
      .select("profile_id")
      .eq("id", currentReq.clinicId)
      .single();

    if (!clinicData) return;

    const { data: profileData } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("id", clinicData.profile_id)
      .single();

    if (!profileData) return;
    const receiverId = profileData.user_id;

    // Call to the /api/messages API route
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestId: selectedRequestId,
        receiverId: receiverId,
        content: maskedContent,
      }),
    });

    if (response.ok) {
      const nowIso = new Date().toISOString();
      await markMessagesAsRead(selectedRequestId, currentUserId);

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          sender_id: currentUserId,
          content: maskedContent,
          created_at: nowIso,
          is_read: false,
        },
      ]);
      setNewMessage("");

      setTimeout(() => scrollToBottom(), 50);

      setRequests((prev) => {
        const updated = prev.map((r) => 
          r.id === selectedRequestId 
            ? { ...r, lastMessageAt: nowIso, hasUnread: false } 
            : r
        );
        updated.sort(sortRequestsByStatusAndActivity);
        return updated;
      });
    }
  };

  if (loading) {
    return <MessagesPanelSkeleton />;
  }

  if (requests.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-6 text-center">
        <MessageSquare className="mx-auto mb-2 text-muted-foreground" size={32} />
        <p className="text-muted-foreground">No conversations available yet.</p>
      </div>
    );
  }

  const activeRequest = requests.find((r) => r.id === selectedRequestId);

  return (
    <div className="grid h-[650px] grid-cols-1 md:grid-cols-12 rounded-lg border border-border bg-card overflow-hidden shadow-sm">
      
      {activeRequest && (
        <BookingInquiryModal
          isOpen={inquiryModalOpen}
          onClose={() => setInquiryModalOpen(false)}
          onInquiryCompleted={() => {
            setInquiryModalOpen(false);
          }}
          clinicName={activeRequest.clinicName}
          clinicId={activeRequest.clinicId}
          requestId={activeRequest.id}
          surgeryName={activeRequest.procedure}
          startDate={activeRequest.startDate}
          endDate={activeRequest.endDate}
        />
      )}

      {/* ================= COLUMN 1 : Patient List ================= */}
      <div className="md:col-span-3 border-r border-border flex flex-col h-full bg-card overflow-hidden">
        <div className="p-4 border-b border-border font-semibold text-lg shrink-0">
          <span>Messages</span>
        </div>
        <div className="flex-1 overflow-y-auto">
          {requests.map((req) => (
            <button
              key={req.id}
              onClick={() => setSelectedRequestId(req.id)}
              className={`w-full text-left p-4 transition-colors border-b border-border/50 block ${
                selectedRequestId === req.id 
                  ? "bg-accent/70 font-medium" 
                  : req.hasUnread 
                  ? "bg-blush-terracotta font-semibold hover:bg-primary/15"
                  : "hover:bg-accent/30"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold text-foreground truncate">{req.clinicName}</p>
                {req.hasUnread && (
                  <span className="flex h-2 w-2 relative shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-600"></span>
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate mt-0.5">{req.procedure}</p>
            </button>
          ))}
        </div>
      </div>

      {/* ================= COLUMN 2 : Discussion Area ================= */}
      <div className={`${showDetails ? "md:col-span-6" : "md:col-span-9"} flex flex-col justify-between bg-muted/5 transition-all duration-300 h-full overflow-hidden`}>
        
        <div className="p-4 border-b border-border bg-card flex justify-between items-center shrink-0">
          <div>
            <h3 className="font-semibold">{activeRequest?.clinicName}</h3>
            <p className="text-xs text-muted-foreground">{activeRequest?.procedure}</p>
          </div>
          
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border border-border hover:bg-accent transition-colors"
          >
            <Info size={14} />
            {showDetails ? "Hide Consultation Details" : "See Consultation Details"}
          </button>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground mt-10">
              No messages yet. Start the conversation below.
            </p>
          ) : (
            messages.map((msg) => {
              const isMe = msg.sender_id === currentUserId;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[75%] rounded-lg px-4 py-2.5 text-sm ${
                      isMe
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border border-border text-foreground"
                    }`}
                  >
                    {msg.content}
                  </div>
                  <span className="text-[10px] text-muted-foreground mt-1">
                    {formatMessageTimestamp(msg.created_at)}
                  </span>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSendMessage} className="p-4 border-t border-border bg-card flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setInquiryModalOpen(true)}
            title="Send document / file to clinic"
            className="p-2.5 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-accent transition-colors flex items-center justify-center"
          >
            <Paperclip size={18} />
          </button>

          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onFocus={() => markMessagesAsRead(selectedRequestId!, currentUserId!)}
            placeholder="Type your message..."
            className="flex-1 rounded-lg border border-border bg-input-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="submit"
            className="rounded-lg bg-primary px-4 py-2.5 text-primary-foreground flex items-center gap-2 hover:opacity-90 transition-opacity"
          >
            <Send size={16} /> Send
          </button>
        </form>
      </div>

      {/* ================= COLUMN 3 : Consultation Details ================= */}
      {showDetails && activeRequest && (
        <div className="md:col-span-3 border-l border-border bg-card p-4 overflow-y-auto flex flex-col justify-between h-full">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h4 className="font-semibold text-sm">Consultation Details</h4>
              <button 
                onClick={() => setShowDetails(false)}
                className="text-muted-foreground hover:text-foreground text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <Stethoscope size={16} className="text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Procedure</p>
                  <p className="font-medium">{activeRequest.procedure}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar size={16} className="text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Requested Dates</p>
                  <p className="font-medium text-xs">
                    {activeRequest.startDate} {activeRequest.endDate !== activeRequest.startDate ? `to ${activeRequest.endDate}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <DollarSign size={16} className="text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Proposed Price</p>
                  <p className="font-medium text-primary">
                    {activeRequest.price !== null ? `$${activeRequest.price.toLocaleString()}` : "TBD"}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar size={16} className="text-primary mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Treatment Duration</p>
                  <p className="font-medium text-primary">
                    {activeRequest.treatmentDays > 0
                      ? `${activeRequest.treatmentDays} day${activeRequest.treatmentDays === 1 ? "" : "s"}`
                      : "TBD"}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-border/60">
                <p className="text-xs text-muted-foreground mb-1">Status</p>
                <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${requestStatusColors[activeRequest.status]}`}>
                  {activeRequest.status}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-border text-center">
            <a
              href={`/dashboard/patient?tab=details&id=${encodeURIComponent(activeRequest.id)}`}
              className="text-xs font-medium text-primary hover:double hover:underline"
            >
              View Full Booking Page →
            </a>
          </div>
        </div>
      )}

    </div>
  );
}
