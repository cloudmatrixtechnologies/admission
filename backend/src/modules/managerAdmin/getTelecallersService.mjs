import User from "../users/userModel.mjs";

const getTelecallers = async () => {
  const telecallers = await User.find({
    role: "telecaller",
  })
    .select("fullName mobileNumber role status")
    .sort({ fullName: 1 })
    .lean();

  return {
    totalTelecallers: telecallers.length,
    telecallers,
  };
};

export default getTelecallers;