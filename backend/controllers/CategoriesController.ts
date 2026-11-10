import { type Request, type Response } from "express";
import CategoriesService from "../services/CategoriesService.ts";
import {
  CreateCategoryData,
  UpdateCategoryData,
} from "../dtos/CategoryData.ts";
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

const updateCategory = async (req: Request, res: Response) => {
  try {
    const categoryData = new UpdateCategoryData(
      req.params.name,
      req.body ?? {},
    );
    const category = await CategoriesService.updateCategory(categoryData);
    res.status(200).json(category);
  } catch (error) {
    handleError(error, res);
  }
};

const deactivateCategory = async (req: Request, res: Response) => {
  try {
    const category = await CategoriesService.deactivateCategory(
      req.params.name as string,
    );
    res.status(200).json(category);
  } catch (error) {
    handleError(error, res);
  }
};

const activateCategory = async (req: Request, res: Response) => {
  try {
    const category = await CategoriesService.activateCategory(
      req.params.name as string,
    );
    res.status(200).json(category);
  } catch (error) {
    handleError(error, res);
  }
};

const deleteCategory = async (req: Request, res: Response) => {
  try {
    const deleted = await CategoriesService.deleteCategory(
      req.params.name as string,
    );
    res
      .status(200)
      .json({ message: "Category deleted successfully", ...deleted });
  } catch (error) {
    handleError(error, res);
  }
};

export {
  activateCategory,
  createCategory,
  deactivateCategory,
  deleteCategory,
  getCategories,
  getCategoryByName,
  updateCategory,
};
