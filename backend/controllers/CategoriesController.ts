import { type Request, type Response } from "express";
import CategoriesService from "../services/CategoriesService.ts";
import { CreateCategoryData } from "../dtos/CategoryData.ts";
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

const createCategory = async (req: Request, res: Response) => {
  try {
    const categoryData = new CreateCategoryData(req.body ?? {});
    const category = await CategoriesService.createCategory(categoryData);
    res.status(201).json(category);
  } catch (error) {
    handleError(error, res);
  }
};

export { createCategory, getCategories, getCategoryByName };
