export const successResponse = (data: any, message: string = "Success") => {
  return { success: true, message, data };
};

export const errorResponse = (error: string) => {
  return { success: false, error };
};

export const paginateQuery = (page: any = 1, limit: any = 10) => {
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.max(1, Math.min(100, Number(limit) || 10));
  const skip = (pageNum - 1) * limitNum;
  return { skip, take: limitNum, page: pageNum };
};
