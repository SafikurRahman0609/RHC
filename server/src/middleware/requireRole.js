const validRoles = new Set([
  "ADMIN",
  "DOCTOR",
  "NURSE",
  "STAFF"
]);

export function requireRole(...allowedRoles) {
  if (
    allowedRoles.length === 0 ||
    allowedRoles.some((role) => !validRoles.has(role))
  ) {
    throw new Error("requireRole needs valid allowed roles.");
  }

  return (req, res, next) => {
    if (!req.membership) {
      return res.status(403).json({
        message: "Facility membership is required."
      });
    }

    const permitted = allowedRoles.some(
      (role) => req.membership.roles.includes(role)
    );

    if (!permitted) {
      return res.status(403).json({
        message: "You do not have permission for this action."
      });
    }

    return next();
  };
}