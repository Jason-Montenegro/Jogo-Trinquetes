import * as ImageUtils from "../models/ProductImage.ts";
import ImageData from "../dtos/ImageData.ts";
import ImageRepository from "../repositories/ImageRepository.ts";
import ProductRepository from "../repositories/ProductRepository.ts";
import { InvalidImageError, UnknownImageError } from "../errors/ImageErrors.ts";
import { UnknownProductError } from "../errors/ProductQueryErrors.ts";
import { type Image } from "../models/Product.ts";

const ImagesService = {
  addImage: async (
    internalCode: string,
    file: Express.Multer.File | undefined,
    imageData: ImageData,
  ): Promise<Image> => {
    if (!file) throw new InvalidImageError("No image file provided");
    // this file gets stored on disk by multer (library dep) before this runs
    // it's middleware set in the route entry point

    try {
      imageData.assertValid();
      const product = await ProductRepository.findById(internalCode);
      if (!product) throw new UnknownProductError(internalCode);

      return await ImageRepository.add(
        internalCode,
        {
          url: ImageUtils.toImageUrl(file.filename),
          altText: imageData.altText ?? product.name,
        },
        imageData.isPrimary,
      );
    } catch (error) {
      await ImageUtils.removeImageFile(file.filename);
      throw error;
    }
  },

  removeImage: async (internalCode: string, imageId: string): Promise<void> => {
    if (!(await ProductRepository.findById(internalCode)))
      throw new UnknownProductError(internalCode);

    const url = ImageUtils.toImageUrl(imageId);
    if (!(await ImageRepository.findOne(internalCode, url)))
      throw new UnknownImageError(internalCode, imageId);

    await ImageRepository.remove(internalCode, url);
    await ImageUtils.removeImageFile(imageId);
  },
};

export default ImagesService;
