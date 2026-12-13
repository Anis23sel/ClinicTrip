"use client";

import React, { JSX, useState } from "react";
import {
  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
} from "lucide-react";
// import AccommodationTab from "../booking/AccommodationTab";
// import TransferTab from "../booking/TransferTab";
import BookingInquiryModal from "../booking/BookingInquiryModal";

function formatRequestDate(
  startDate: string | null,
  endDate: string | null
) {
  if (!startDate) return "Not specified";

  const start = new Date(
    `${startDate}T00:00:00`
  ).toLocaleDateString();

  if (!endDate || startDate === endDate) {
    return start;
  }

  return `${start} - ${new Date(
    `${endDate}T00:00:00`
  ).toLocaleDateString()}`;
}

type Booking = {
  id: string | number;
  clinicId: string;
  clinicName: string;
  procedure: string;
  startDate: string;
  endDate: string;
  finalStartDate: string | null;
  finalEndDate: string | null;
  doctor: string;
  date: string;
  location: string;

  // Price can now be null until the clinic proposes one
  price: number | null;

  status:
    | "confirmed"
    | "pending"
    | "completed"
    | "cancelled";

  accommodation: string | null;
  inquiryCompleted: boolean;
  clinicDecision: boolean;
  patientDecision: boolean;
  cancelledAt: string | null;
  cancelledBy: string | null;
  clinicTripPaidAt: string | null;
};

interface Props {
  booking: Booking;
  onOpenMessages?: (requestId: string) => void;
  onViewDetails?: (requestId: string) => void; // <--- Ajouté ici
}

const statusConfig: Record<
  Booking["status"],
  {
    color: string;
    icon: JSX.Element;
  }
> = {
  confirmed: {
    color: "bg-primary text-primary-foreground",
    icon: <CheckCircle size={16} />,
  },

  pending: {
    color: "bg-accent text-muted-foreground",
    icon: <Clock size={16} />,
  },

  completed: {
    color: "bg-primary text-primary-foreground",
    icon: <CheckCircle size={16} />,
  },

  cancelled: {
    color: "bg-blush-terracotta/60 text-deep-clay-brown",
    icon: <XCircle size={16} />,
  },
};

export default function BookingCard({
  booking,
  onOpenMessages,
  onViewDetails,
}: Props) {
  // Manage Booking is temporarily disabled.
  // const [expanded, setExpanded] = useState(false);

  const [inquiryOpen, setInquiryOpen] =
    useState(false);

  const [inquiryCompleted, setInquiryCompleted] =
    useState(booking.inquiryCompleted);

  const [cancelling, setCancelling] =
    useState(false);

  const [patientDecision, setPatientDecision] =
    useState(booking.patientDecision);

  const [accepting, setAccepting] =
    useState(false);

  /* Manage Booking sample accommodation data, kept for later reactivation.
  const sampleAccommodations = [
    {
      id: "1",
      name: "Partner Hotel Premium",
      distance: "5 min from clinic",
      roomTypes: [
        {
          type: "Double Bed Room",
          price: 80,
        },
        {
          type: "Suite",
          price: 120,
        },
      ],
    },

    {
      id: "2",
      name: "Partner Hotel Standard",
      distance: "10 min from clinic",
      roomTypes: [
        {
          type: "Double Bed Room",
          price: 55,
        },
      ],
    },
  ];

  const [localBooking, setLocalBooking] =
    useState({
      doctorId: "",
      date: booking.date || "",
      accommodationId:
        sampleAccommodations[0]?.id || "",
      roomType:
        sampleAccommodations[0]?.roomTypes[0]
          ?.type || "",
      includeBreakfast: false,
      includeDinner: false,
      nights: 1,
      transferPackage: false,
    });
  */

  // --------------------------------------------------
  // Cancel request
  // --------------------------------------------------

  const handleCancel = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this consultation?"
    );

    if (!confirmed) return;

    setCancelling(true);

    try {
      const response = await fetch("/api/patient-requests/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: String(booking.id) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We could not cancel this consultation.");
    } catch (error) {
      console.error(
        "Failed to cancel consultation:",
        error
      );

      alert(
        error instanceof Error ? error.message : "We could not cancel this consultation. Please try again."
      );

      setCancelling(false);
      return;
    }

    window.location.reload();
  };

  // --------------------------------------------------
  // Accept proposal
  // --------------------------------------------------

  const handleAcceptRequest = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to accept this proposal?"
    );

    if (!confirmed) return;

    setAccepting(true);

    try {
      const response = await fetch(
        "/api/patient-requests/accept",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            requestId: String(booking.id),
          }),
        }
      );

      const result =
        await response.json();

      if (!response.ok) {
        throw new Error(
          result.error ||
            "We could not accept this proposal."
        );
      }

      setPatientDecision(true);
    } catch (error) {
      console.error(
        "Failed to accept proposal:",
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : "We could not accept this proposal."
      );
    } finally {
      setAccepting(false);
    }
  };

  // --------------------------------------------------
  // Request status
  // --------------------------------------------------

  function getRequestStatus(
    booking: Booking
  ) {
  if (booking.cancelledAt) {
    return {
      label: "Case declined",
      color: "bg-accent text-muted-foreground",
      icon: <XCircle size={16} />,
    };
  }

    if (
      booking.clinicDecision &&
      booking.patientDecision
    ) {
      return {
        label: "Confirmed",
        color: "bg-primary text-primary-foreground",
        icon: <CheckCircle size={16} />,
      };
    }

    if (booking.clinicDecision) {
      return {
        label: "Confirmation required",
        color: "bg-blush-terracotta/60 text-deep-clay-brown",
        icon: <CheckCircle size={16} />,
      };
    }

    if (booking.inquiryCompleted) {
      return {
        label: "Under review",
        color: "bg-blush-terracotta/35 text-burnt-sienna",
        icon: <Clock size={16} />,
      };
    }

    return {
      label: "Request submitted",
      color: "bg-blush-terracotta/60 text-deep-clay-brown",
      icon: <Clock size={16} />,
    };
  }

  const isConfirmed =
    !booking.cancelledAt &&
    booking.clinicDecision &&
    patientDecision;

  const requestStatus =
    getRequestStatus({
      ...booking,
      inquiryCompleted,
      patientDecision,
    });

  return (
    <>
      {/* Inquiry Modal */}

      <BookingInquiryModal
        isOpen={inquiryOpen}
        onClose={() =>
          setInquiryOpen(false)
        }
        onInquiryCompleted={() => {
          setInquiryCompleted(true);
        }}
        clinicName={booking.clinicName}
        clinicId={booking.clinicId}
        requestId={String(booking.id)}
        surgeryName={booking.procedure}
        startDate={booking.startDate}
        endDate={booking.endDate}
      />

      {/* Card */}

      <div
        className={`bg-card rounded-lg border p-6 shadow-sm shadow-deep-clay-brown/5 transition-shadow hover:shadow-lg hover:shadow-deep-clay-brown/10 ${
          isConfirmed ? "border-primary" : "border-border"
        }`}
      >
        {/* Header */}

        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-xl font-semibold mb-1">
              {booking.clinicName}
            </h3>

            <p className="text-muted-foreground">
              {booking.procedure}
            </p>
          </div>

          <div
            className={`px-3 py-1 rounded-full text-sm flex items-center gap-2 ${requestStatus.color}`}
          >
            {requestStatus.icon}

            <span>
              {requestStatus.label}
            </span>
          </div>
        </div>

        {/* Information */}

        <div className="grid md:grid-cols-3 gap-4 mb-4">
          {/* Doctor */}

          <div>
            <p className="text-sm text-muted-foreground">
              Doctor
            </p>

            <p className="font-medium">
              {booking.doctor}
            </p>
          </div>

          {/* Date */}

          <div>
            <p className="text-sm text-muted-foreground">
                Requested Dates
            </p>

  <p className="font-medium">
    {booking.date}
  </p>

  {(booking.finalStartDate || booking.finalEndDate) && (
    <div className="mt-2 space-y-1">
      <p className="text-sm text-muted-foreground">
        Final surgery dates
      </p>

      <p className="font-medium text-primary">
        Start: {booking.finalStartDate || "Not specified"} End: {booking.finalEndDate || "Not specified"}
        
      </p>
    </div>
  )}
</div>

          {/* Price */}

          <div>
            <p className="text-sm text-muted-foreground">
              Price
            </p>

            <p className="font-medium text-primary">
              {booking.price !== null
                ? `$${booking.price.toLocaleString()}`
                : "TBD"}
            </p>
          </div>
        </div>

        {/* Accommodation */}

        {booking.accommodation && (
          <div className="bg-accent/30 rounded p-3 mb-4">
            <p className="text-sm font-medium">
              Accommodation Included
            </p>

            <p className="text-sm text-muted-foreground">
              {booking.accommodation}
            </p>
          </div>
        )}

        {/* Buttons */}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => {
              if (onViewDetails) {
                onViewDetails(String(booking.id));
              }
            }}
            className={`px-4 py-2 border rounded-lg transition-colors ${
              isConfirmed
                ? "border-primary bg-accent text-primary hover:bg-accent/80"
                : "border-border hover:bg-accent"
            }`}
          >
            {isConfirmed ? "Finalize Booking" : "View Details"}
          </button>

          {!booking.cancelledAt && booking.status === "pending" &&
            !inquiryCompleted && (
              <button
                type="button"
                onClick={() => {
                  if (onOpenMessages) {
                    onOpenMessages(String(booking.id));
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                >
                <MessageSquare size={16} />
                Send Message
              </button>
            )}

          {!booking.cancelledAt && booking.status === "pending" &&
            inquiryCompleted &&
            !booking.clinicDecision && (
              <button
                type="button"
                onClick={() =>
                  setInquiryOpen(true)
                }
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
              >
                Contact the Clinic
              </button>
            )}

          {!booking.cancelledAt && booking.status === "pending" &&
            inquiryCompleted &&
            booking.clinicDecision &&
            !patientDecision && (
              <button
                type="button"
                onClick={
                  handleAcceptRequest
                }
                disabled={accepting}
                className="px-4 py-2 rounded-lg bg-green-600 text-white hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {accepting
                  ? "Accepting..."
                  : "Accept proposal"}
              </button>
            )}

          {!booking.cancelledAt && !booking.clinicTripPaidAt && (
            <button
              type="button"
              onClick={handleCancel}
              disabled={cancelling}
              className="px-4 py-2 border border-destructive text-destructive rounded-lg hover:bg-destructive hover:text-destructive-foreground transition-all disabled:opacity-50"
            >
              {cancelling
                ? "Cancelling..."
                : "Cancel"}
            </button>
          )}

          {booking.cancelledAt && (
            <p className="self-center text-sm text-muted-foreground">
              Cancelled by {booking.cancelledBy || "a participant"} on{" "}
              {new Date(booking.cancelledAt).toLocaleDateString()}.
            </p>
          )}
        </div>

        {/* Manage Booking temporarily disabled
        {booking.clinicDecision &&
          patientDecision && (
            <div className="mt-4">
              <button
                onClick={() =>
                  setExpanded((s) => !s)
                }
                className="text-sm font-medium text-primary hover:underline"
              >
                {expanded
                  ? "Hide"
                  : "Manage Booking"}
              </button>

              {expanded && (
                <div className="mt-3 space-y-4">
                  <div className="border border-border rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="rounded-full bg-blush-terracotta w-8 h-8 flex items-center justify-center font-semibold">
                        1
                      </div>

                      <h4 className="font-semibold">
                        Accommodation
                      </h4>
                    </div>

                    <AccommodationTab
                      accommodations={
                        sampleAccommodations
                      }
                      booking={
                        localBooking as any
                      }
                      setBooking={
                        setLocalBooking as any
                      }
                    />
                  </div>

                  <div className="border border-border rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="rounded-full bg-blush-terracotta w-8 h-8 flex items-center justify-center font-semibold">
                        2
                      </div>

                      <h4 className="font-semibold">
                        Transfer
                      </h4>
                    </div>

                    <TransferTab
                      booking={
                        localBooking as any
                      }
                      setBooking={
                        setLocalBooking as any
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        */}
      </div>
    </>
  );
}
