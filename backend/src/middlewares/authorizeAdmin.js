export const authorizeAdmin = (req, res, next) => {
  if (req.user?.userType !== "ADMIN") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin privileges required.",
    });
  }

  const allowedRoles = ["DIRECTOR", "HOD"];
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to perform this action.",
    });
  }

  next();
};
