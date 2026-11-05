import { type Request, type Response } from "express";
import CategoryData from "../dtos/CategoryData.ts";
import CategoriesService from "../services/CategoriesService.ts";
import { handleError } from "../errors/handleError.ts";

const deactivateCategory = async (req: Request, res: Response) => {
  try {
    const data = new CategoryData(req.params.name);
    const category = await CategoriesService.deactivateCategory(data);
    res.status(200).json(category);
  } catch (error) {
    handleError(error, res);
  }
};

export { deactivateCategory };
