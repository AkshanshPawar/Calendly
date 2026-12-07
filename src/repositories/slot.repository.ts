import { prisma } from "../config/database.js";
import { getDbClient, type DbClient } from "./db-client.js";

export async function findBookedSlotsByHostInRange(
  hostId: number,
  startDate: Date,
  endDate: Date,
) {
  return prisma.slot.findMany({
    where: {
      hostId,
      startAt: {
        gte: startDate,
        lte: endDate,
      },
      status: "BOOKED",
    },
  });
}

export async function upsertAvailableSlot(
  hostId: number,
  eventTypeId: number,
  startAt: Date,
  endAt: Date,
  db?: DbClient,
) {
  const client = getDbClient(db);
  return client.slot.upsert({
    where: {
      eventTypeId_startAt_endAt: { eventTypeId, startAt, endAt },
    },
    update: { hostId, status: "AVAILABLE" },
    create: { hostId, eventTypeId, startAt, endAt, status: "AVAILABLE" },
  });
}

export async function blockSlot(id: string, db?: DbClient) {
  const client = getDbClient(db);
  return client.slot.update({ where: { id }, data: { status: "BLOCKED" } });
}

export async function findSlotById(id: string, db?: DbClient) {
  const client = getDbClient(db);
  return client.slot.findUnique({ where: { id } });
}

export async function markSlotBookedIfAvailable(id: string, db?: DbClient) {
  const client = getDbClient(db);
  return client.slot.updateMany({
    where: { id, status: "AVAILABLE" },
    data: { status: "BOOKED" },
  });
}

export async function lockSlotForUpdate(id: string, db?: DbClient) {
  const client = getDbClient(db);
  return client.$queryRaw<{ id: string }[]>`
    SELECT id FROM slots WHERE id = ${id} FOR UPDATE
  `;
}

export async function markSlotBooked(id: string, db?: DbClient) {
  const client = getDbClient(db);
  return client.slot.update({ where: { id }, data: { status: "BOOKED" } });
}

export async function markSlotAvailable(id: string, db?: DbClient) {
  const client = getDbClient(db);
  return client.slot.update({ where: { id }, data: { status: "AVAILABLE" } });
}

export async function findAvailableSlotsForEventType(
  hostId: number,
  eventTypeId: number,
  fromDate: Date,
  toDate: Date,
) {
  return prisma.slot.findMany({
    where: {
      hostId,
      eventTypeId,
      status: "AVAILABLE",
      startAt: {
        gte: fromDate,
        lte: toDate,
      },
    },
    orderBy: { startAt: "asc" },
    select: {
      id: true,
      startAt: true,
      endAt: true,
      status: true,
    },
  });
}
