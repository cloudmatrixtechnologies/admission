
import mongoose from "mongoose";

const followUpSchema = new mongoose.Schema(
  {
    followUpDate: {
      type: Date,
      required: true,
    },
    timeSlot: {
      type: String,
      enum: ["morning", "afternoon", "evening"],
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ["pending", "completed", "missed"],
      default: "pending",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

const leadHistorySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
    },
    previousStatus: {
      type: String,
    },
    newStatus: {
      type: String,
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    performedByType: {
      type: String,
      enum: ["user", "system"],
      default: "user",
    },
  },
  { timestamps: true }
);

const callLogSchema = new mongoose.Schema(
  {
    outcome: {
      type: String,
      enum: [
        "connected",
        "follow_up",
        "not_interested",
        "busy",
        "no_answer",
      ],
      required: true,
    },
    remarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    calledAt: {
      type: Date,
      default: Date.now,
    },
    calledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

const leadSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      immutable: true,
    },

    interestedColleges: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "College",
        required: true,
      },
    ],

    interestedCourses: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Course",
        required: true,
      },
    ],

    source: {
  type: String,
  enum: [
    "website",
    "wishlist",
    "direct",
    "telecaller",
    "other",
    "registration",
  ],
  default: "website",
},

    status: {
      type: String,
      enum: [
        "new",
        "assigned",
        "contacted",
        "interested",
        "not_interested",
        "follow_up",
        "shared",
        "under_review",
        "accepted",
        "rejected",
        "re_requested",
        "converted",
        "closed",
      ],
      default: "new",
    },

    callStatus: {
      type: String,
      enum: [
        "not_called",
        "called",
        "connected",
        "not_connected",
        "interested",
        "not_interested",
        "follow_up_required",
      ],
      default: "not_called",
    },

    assignedTelecaller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    assignedAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    assignedAdminRole: {
      type: String,
      enum: ["collegeAdmin", "consultationAdmin"],
      default: null,
    },

    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    assignedAt: {
      type: Date,
      default: null,
    },

    reviewRemarks: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    callLogs: {
      type: [callLogSchema],
      default: [],
    },

    followUps: {
      type: [followUpSchema],
      default: [],
    },

    history: {
      type: [leadHistorySchema],
      default: [],
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
  },
  {
    timestamps: true,
    strict: "throw",
  }
);

// Indexes

leadSchema.index({
  student: 1,
  interestedColleges: 1,
});

leadSchema.index({
  assignedTelecaller: 1,
  status: 1,
});

leadSchema.index({
  assignedAdmin: 1,
  assignedAdminRole: 1,
  status: 1,
});

leadSchema.index({
  createdAt: -1,
});

leadSchema.index({
  assignedTelecaller: 1,
  "followUps.followUpDate": 1,
  "followUps.status": 1,
});

leadSchema.index({
  "callLogs.calledBy": 1,
  "callLogs.calledAt": -1,
});

const Lead = mongoose.model("Lead", leadSchema);

export default Lead;
// Update telecaller lead call status.
export const updateTelecallerCallStatus = async (
  telecallerId,
  leadId,
  data
) => {
  if (!mongoose.isValidObjectId(telecallerId)) {
    throw createError("Invalid telecaller ID.", 400);
  }

  if (!mongoose.isValidObjectId(leadId)) {
    throw createError("Invalid lead ID.", 400);
  }

  const allowedOutcomes = [
    "connected",
    "follow_up",
    "not_interested",
    "busy",
    "no_answer",
  ];

  if (!allowedOutcomes.includes(data.outcome)) {
    throw createError("Invalid call outcome.", 400);
  }

  const callStatusMap = {
    connected: "connected",
    follow_up: "follow_up_required",
    not_interested: "not_interested",
    busy: "not_connected",
    no_answer: "not_connected",
  };

  const lead = await Lead.findOne({
    _id: leadId,
    assignedTelecaller: telecallerId,
    isActive: true,
  });

  if (!lead) {
    throw createError("Assigned lead not found.", 404);
  }

  const previousStatus = lead.status;

  lead.callStatus = callStatusMap[data.outcome];

  if (data.outcome === "connected") {
    lead.status = "contacted";
  } else if (data.outcome === "follow_up") {
    lead.status = "follow_up";
  } else if (data.outcome === "not_interested") {
    lead.status = "not_interested";
  }

  lead.callLogs.push({
    outcome: data.outcome,
    remarks: data.remarks || "",
    calledAt: new Date(),
    calledBy: telecallerId,
  });

  lead.history.push({
    action: "Telecaller updated call status",
    previousStatus,
    newStatus: lead.status,
    remarks: data.remarks || "",
    performedBy: telecallerId,
    performedByType: "user",
  });

  await lead.save();

  return lead;
};
