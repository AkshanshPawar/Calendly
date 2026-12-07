import { prisma } from "../config/database.js";
import { DateTime } from "luxon";
import type { CreateBookingDto, ListHostBookingsQuery } from "../dtos/booking.dto.js";
import {
  cancelBookingById,
  createBooking,
  findBookingById,
  findHostBookings,
} from "../repositories/booking.repository.js";
import {
  findSlotById,
  lockSlotForUpdate,
  markSlotAvailable,
  markSlotBooked,
  markSlotBookedIfAvailable,
} from "../repositories/slot.repository.js";
import { badRequest, forbidden, notFound } from "../utils/api-error.js";
import type { Slot } from "../../generated/prisma/client.js";
import {
  startCreateGoogleCalendarEventWorkflow,
  startRegenerateHostSlotsWorkflow,
  startSendBookingConfirmationEmailWorkflow,
} from "../temporal/client.js";

async function triggerSlotRegen(hostId: number, slotStartAt: Date) {
  const date = slotStartAt.toISOString().split("T")[0];
  if (!date) return;
  await startRegenerateHostSlotsWorkflow({ hostId, from: date, to: date });
  console.log(`[booking] Triggered slot regeneration for host ${hostId} on ${date}`);
}

async function postBookingActions(hostId: number, booking: {
  id: number;
  status: string;
  slot: { startAt: Date; endAt: Date };
}) {
  await triggerSlotRegen(hostId, booking.slot.startAt);
  await startSendBookingConfirmationEmailWorkflow(booking.id);
  await startCreateGoogleCalendarEventWorkflow(booking.id);
  return formatBookingResponse(booking);
}

function validateSlotForBooking(slot: Slot | null): Slot {
  if (!slot) throw notFound("Slot not found");
  if (slot.status !== "AVAILABLE") throw badRequest("Slot is not available");
  if (slot.startAt <= new Date()) throw badRequest("Slot has already started");
  return slot;
}

function formatBookingResponse(booking: {
  id: number;
  status: string;
  slot: { startAt: Date; endAt: Date };
}) {
  return {
    booking: {
      id: booking.id,
      status: booking.status,
      startAt: booking.slot.startAt.toISOString(),
      endAt: booking.slot.endAt.toISOString(),
    },
  };
}

export async function createBookingOptimistically(
  userId: number,
  dto: CreateBookingDto,
) {
  const booking = await prisma.$transaction(async (tx) => {
    const slot = validateSlotForBooking(await findSlotById(dto.slotId, tx));
    const updated = await markSlotBookedIfAvailable(dto.slotId, tx);
    if (updated.count !== 1) throw badRequest("Slot is not available");

    return createBooking({
        slotId: dto.slotId,
        inviteeEmail: dto.inviteeEmail,
        inviteeName: dto.inviteeName,
        inviteeNotes: dto.inviteeNotes,
        hostId: userId,
        eventTypeId: slot.eventTypeId,
      }, tx);
  });
  return postBookingActions(userId, booking);
}

export async function createBookingPessimistically(
  userId: number,
  dto: CreateBookingDto,
) {
  const booking = await prisma.$transaction(async (tx) => {
    const locked = await lockSlotForUpdate(dto.slotId, tx);
    if (locked.length === 0) throw notFound("Slot not found");
    const slot = validateSlotForBooking(await findSlotById(dto.slotId, tx));
    await markSlotBooked(dto.slotId, tx);

    return createBooking({
        slotId: dto.slotId,
        inviteeEmail: dto.inviteeEmail,
        inviteeName: dto.inviteeName,
        inviteeNotes: dto.inviteeNotes,
        hostId: userId,
        eventTypeId: slot.eventTypeId,
      }, tx);
  });
  return postBookingActions(userId, booking);
}

function formatBookingListItem(booking: {
  id: number;
  status: string;
  inviteeEmail: string;
  inviteeName: string;
  inviteeNotes: string | null;
  meetLink: string | null;
  cancelledAt: Date | null;
  slot: { startAt: Date; endAt: Date };
  eventType: {
    id: number;
    title: string;
    slug: string;
    durationMinutes: number;
    locationType: string;
    locationValue: string | null;
  };
}) {
  return {
    id: booking.id,
    status: booking.status,
    inviteeEmail: booking.inviteeEmail,
    inviteeName: booking.inviteeName,
    inviteeNotes: booking.inviteeNotes,
    meetLink: booking.meetLink,
    cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
    startAt: booking.slot.startAt.toISOString(),
    endAt: booking.slot.endAt.toISOString(),
    eventType: booking.eventType,
  };
}

export async function listHostBookings(hostId: number, query: ListHostBookingsQuery) {
  const from = query.from
    ? DateTime.fromISO(query.from, { zone: "utc" }).startOf("day").toJSDate()
    : undefined;
  const to = query.to
    ? DateTime.fromISO(query.to, { zone: "utc" }).endOf("day").toJSDate()
    : undefined;
  const bookings = await findHostBookings(hostId, {
    status: query.status,
    from,
    to,
  });
  return { bookings: bookings.map(formatBookingListItem) };
}

export async function cancelHostBooking(hostId: number, bookingId: number) {
  const existing = await findBookingById(bookingId);
  if (!existing) {
    throw notFound("Booking not found");
  }
  if (existing.hostId !== hostId) {
    throw forbidden("You are not authorized to cancel this booking");
  }
  if (existing.status === "CANCELLED") {
    throw badRequest("Booking is already cancelled");
  }

  const cancelled = await prisma.$transaction(async (tx) => {
    const updatedBooking = await cancelBookingById(bookingId, tx);
    if (existing.slot.startAt > new Date()) {
      await markSlotAvailable(existing.slotId, tx);
    }
    return updatedBooking;
  });

  if (existing.slot.startAt > new Date()) {
    await triggerSlotRegen(hostId, existing.slot.startAt);
  }

  return formatBookingListItem(cancelled);
}
