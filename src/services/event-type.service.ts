import slug from "slug";
import {
  create,
  findActiveByHostIdAndEventSlug,
  findActiveEventTypesByHost,
  findByHostId,
  getById,
  remove,
  slugExistsForHost,
  update,
} from "../repositories/event-type.repository.js";
import {
  CreateEventTypeDto,
  UpdateEventTypeDto,
} from "../dtos/event-type.dto.js";
import { badRequest, conflict, forbidden, notFound } from "../utils/api-error.js";
import { findBySlug, getUserById } from "../repositories/user.repository.js";
import { startRegenerateHostSlotsWorkflow } from "../temporal/client.js";
import {
  findAvailableSlotsForEventType,
  findSlotById,
} from "../repositories/slot.repository.js";
import type { CreateBookingDto } from "../dtos/booking.dto.js";
import { createBookingPessimistically } from "./booking.service.js";
import { DateTime } from "luxon";
import { SLOT_GENERATION_DAYS } from "../config/env.js";

export async function listEventTypes(hostId: number) {
  const eventTypes = await findByHostId(hostId);
  return eventTypes;
}

export async function createEventType(
  hostId: number,
  data: CreateEventTypeDto,
) {
  const slugPassed = data.slug ?? slug(data.title, { lower: true });

  if (!slugPassed) {
    throw conflict("Could not generate a slug for the event type");
  }

  const isSlugTaken = await slugExistsForHost(hostId, slugPassed);

  if (isSlugTaken) {
    throw conflict(
      "A event type with this slug already exists, please use a different slug",
    );
  }
  const eventType = await create(hostId, { ...data, slug: slugPassed });
  await startRegenerateHostSlotsWorkflow({ hostId });
  return eventType;
}

export async function removeEventType(hostId: number, id: number) {
  const eventType = await getById(id);
  if (!eventType) {
    throw notFound("Event type not found");
  }
  if (eventType.hostId !== hostId) {
    throw forbidden("You are not authorized to delete this event type");
  }
  const removedEventType = await remove(id);
  await startRegenerateHostSlotsWorkflow({ hostId });
  return removedEventType;
}

export async function getEventTypeById(id: number, hostId: number) {
  const eventType = await getById(id);
  if (!eventType) {
    throw notFound("Event type not found");
  }
  if (eventType.hostId !== hostId) {
    throw forbidden("You are not authorized to view this event type");
  }
  return eventType;
}

async function resolvePublicHost(userIdentifier: string | number) {
  const identifier = String(userIdentifier).trim();
  const host = /^\d+$/.test(identifier)
    ? await getUserById(Number(identifier))
    : await findBySlug(identifier);

  if (!host) {
    throw notFound("Host not found");
  }

  return host;
}

async function resolvePublicHostAndEvent(
  userIdentifier: string | number,
  eventSlug: string,
) {
  const host = await resolvePublicHost(userIdentifier);

  const eventType = await findActiveByHostIdAndEventSlug(host.id, eventSlug);
  if (!eventType) {
    throw notFound("Event type not found");
  }

  return { host, eventType };
}

export async function getPublicHostProfile(userIdentifier: string | number) {
  const host = await resolvePublicHost(userIdentifier);
  const eventTypes = await findActiveEventTypesByHost(host.id);

  return {
    host: {
      id: host.id,
      name: host.name,
      email: host.email,
      slug: host.slug,
      timezone: host.timezone,
    },
    eventTypes: eventTypes.map((et) => ({
      id: et.id,
      title: et.title,
      slug: et.slug,
      description: et.description,
      durationMinutes: et.durationMinutes,
      locationType: et.locationType,
      locationValue: et.locationValue,
    })),
  };
}

export async function getEventTypeByPublic(
  userIdentifier: string | number,
  eventSlug: string,
) {
  const { host, eventType } = await resolvePublicHostAndEvent(
    userIdentifier,
    eventSlug,
  );
  return {
    eventType: {
      id: eventType.id,
      title: eventType.title,
      slug: eventType.slug,
      description: eventType.description,
      durationMinutes: eventType.durationMinutes,
      locationType: eventType.locationType,
      locationValue: eventType.locationValue,
    },
    host: {
      id: host.id,
      name: host.name,
      email: host.email,
      slug: host.slug,
      timezone: host.timezone,
    },
  };
}

export async function getPublicEventSlots(
  userIdentifier: string | number,
  eventSlug: string,
  from?: string,
  to?: string,
) {
  const { host, eventType } = await resolvePublicHostAndEvent(
    userIdentifier,
    eventSlug,
  );

  const now = DateTime.utc();
  const fromDt = from
    ? DateTime.fromISO(from, { zone: "utc" }).startOf("day")
    : now;
  const effectiveFrom = fromDt < now ? now : fromDt;

  const toDt = to
    ? DateTime.fromISO(to, { zone: "utc" }).endOf("day")
    : now.plus({ days: SLOT_GENERATION_DAYS }).endOf("day");

  if (!effectiveFrom.isValid || !toDt.isValid) {
    throw badRequest("Invalid date range");
  }

  const slots = await findAvailableSlotsForEventType(
    host.id,
    eventType.id,
    effectiveFrom.toJSDate(),
    toDt.toJSDate(),
  );

  return {
    slots: slots.map((slot) => ({
      id: slot.id,
      startAt: slot.startAt.toISOString(),
      endAt: slot.endAt.toISOString(),
      status: slot.status,
    })),
  };
}

export async function createPublicEventBooking(
  userIdentifier: string | number,
  eventSlug: string,
  dto: CreateBookingDto,
) {
  const { host, eventType } = await resolvePublicHostAndEvent(
    userIdentifier,
    eventSlug,
  );

  const slot = await findSlotById(dto.slotId);
  if (!slot || slot.hostId !== host.id || slot.eventTypeId !== eventType.id) {
    throw notFound("Slot not found for this event type");
  }

  return createBookingPessimistically(host.id, dto);
}

export async function updateEventType(
  hostId: number,
  id: number,
  data: UpdateEventTypeDto,
) {
  const eventType = await getById(id);
  if (!eventType) {
    throw notFound("Event type not found");
  }
  if (eventType.hostId !== hostId) {
    throw forbidden("You are not authorized to update this event type");
  }
  if (data.slug && data.slug !== eventType.slug) {
    const isSlugTaken = await slugExistsForHost(hostId, data.slug);
    if (isSlugTaken) {
      throw conflict(
        "A event type with this slug already exists, please use a different slug",
      );
    }
  }

  const updatedEventType = await update(id, data);
  await startRegenerateHostSlotsWorkflow({ hostId });
  return updatedEventType;
}
