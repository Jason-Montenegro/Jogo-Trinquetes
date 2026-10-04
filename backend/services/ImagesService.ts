import ProductRepository from "../repositories/ProductRepository.ts";
import ImageRepository from "../repositories/ImageRepository.ts";
import { type Image } from "../models/Product.ts";
import { imageUrl, removeImageFile } from "../models/ProductImage.ts";
import ImageData from "../dtos/ImageData.ts";
import {
  InvalidImageError,
  UnknownImageError,
  UnknownProductError,
} from "../errors/ProductErrors.ts";

const ImagesService = {
  addImage: async (
    internalCode: string,
    file: Express.Multer.File | undefined,
    imageData: ImageData,
  ): Promise<Image> => {
    if (!file) throw new InvalidImageError(["image"]);
    // this file gets stored on disk by multer (library dep) before this runs
    // it's middleware set in the route entry point
    try {
      if (imageData.invalidFields.length > 0)
        throw new InvalidImageError(imageData.invalidFields);

      const product = await ProductRepository.findById(internalCode);
      if (!product) throw new UnknownProductError(internalCode);

      return await ImageRepository.add(
        internalCode,
        {
          url: imageUrl(file.filename),
          altText: imageData.altText ?? product.name,
        },
        imageData.isPrimary,
      );
    } catch (error) {
      await removeImageFile(file.filename);
      throw error;
    }
  },

  removeImage: async (internalCode: string, imageId: string): Promise<void> => {
    if (!(await ProductRepository.findById(internalCode)))
      throw new UnknownProductError(internalCode);

    const url = imageUrl(imageId);
    if (!(await ImageRepository.findOne(internalCode, url)))
      throw new UnknownImageError(internalCode, imageId);

    await ImageRepository.remove(internalCode, url);
    await removeImageFile(imageId);
  },
};

export default ImagesService;
