// A workspace has exactly one owner. Letting anyone hand out the OWNER role
// here would create a second one, so it only moves through ownership transfer.
export const requireMemberRolePermission = (req, res, next) => {
    if (req.body.role === "OWNER") {
        return res.status(403).json({
            success: false,
            message:
                "The OWNER role can only be assigned by transferring ownership",
        });
    }

    next();
};
