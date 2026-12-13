"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCustomer } from "@/lib/auth0";
import { db } from "@/lib/db";

/** Supprime une création, seulement si elle appartient au client connecté. */
export async function deleteCreation(id: unknown): Promise<void> {
  const customer = await requireCustomer("/mon-espace");
  const parsed = z.string().min(1).max(64).safeParse(id);
  if (!parsed.success) return;
  await db.creation.deleteMany({ where: { id: parsed.data, userSub: customer.sub } });
  revalidatePath("/mon-espace");
}
