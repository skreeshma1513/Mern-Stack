const mongoose = require("mongoose");

const managerBootstrapSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: "manager-signup"
    },
    managerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    usedAt: {
      type: Date,
      required: true
    }
  },
  { versionKey: false }
);

module.exports = mongoose.model("ManagerBootstrap", managerBootstrapSchema);
