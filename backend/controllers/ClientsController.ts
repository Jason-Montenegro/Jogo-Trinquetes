import type { Request, Response } from "express";
import { handleError } from "../errors/handleError.ts";
import { UnknownClientError } from "../errors/ClientErrors.ts";
import ClientRepository from "../repositories/ClientRepository.ts";
import AdminOrderViewRepository from "../repositories/AdminOrderViewRepository.ts";

export async function getClients(_req: Request, res: Response) {
  try {
    res.json(await ClientRepository.findAll());
  } catch (error) {
    handleError(error, res);
  }
}

export async function getClient(req: Request, res: Response) {
  try {
    const username = String(req.params.username);
    const client = await ClientRepository.findOne(username);
    if (!client) throw new UnknownClientError(username);
    const orders = await AdminOrderViewRepository.findByClient(username);
    res.json({ client, orders });
  } catch (error) {
    handleError(error, res);
  }
}
