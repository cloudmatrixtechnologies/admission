
import getTelecallers from "./getTelecallersService.mjs";

const getTelecallersController = async (req, res, next) => {
  try {
    const result = await getTelecallers();

    return res.status(200).json({
      success: true,
      message: "Telecallers fetched successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export {
  getTelecallersController,
};
