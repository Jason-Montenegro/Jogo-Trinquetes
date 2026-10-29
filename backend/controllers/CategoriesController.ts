import { type Request, type Response } from "express";
import CategoriesService from "../services/CategoriesService.ts";
import { handleError } from "../errors/handleError.ts";

const getCategories = async (_req: Request, res: Response) => {
  try {
    const categories = await CategoriesService.getCategories();
    res.status(200).json(categories);
  } catch (error) {
    handleError(error, res);
  }
};

const getCategoryByName = async (req: Request, res: Response) => {
  try {
    const category = await CategoriesService.getCategory(
      req.params.name as string,
    );
    res.status(200).json(category);
  } catch (error) {
    handleError(error, res);
  }
};

export { getCategories, getCategoryByName };
