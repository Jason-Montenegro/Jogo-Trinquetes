import { type Request, type Response } from "express";
import ImagesService from "../services/ImagesService.ts";
import ImageData from "../dtos/ImageData.ts";
import { handleError } from "../errors/handleError.ts";

const addImage = async (req: Request, res: Response) => {
  try {
    const imageData = new ImageData(req.body);
    const image = await ImagesService.addImage(
      req.params.id as string,
      req.file,
      imageData,
    );
    res.status(201).json(image);
  } catch (error) {
    handleError(error, res);
  }
};

const deleteImage = async (req: Request, res: Response) => {
  try {
    await ImagesService.removeImage(
      req.params.id as string,
      req.params.imageId as string,
    );
    res.status(200).json({ message: "Image deleted successfully" });
  } catch (error) {
    handleError(error, res);
  }
};

export { addImage, deleteImage };
