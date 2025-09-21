
const httpStatus = require("http-status");
const { ChangeRequests, RelivingFormApprovalRequest } = require("../models");
const ApiError = require("../utils/ApiError");

const postRequestChanges = async (body) => {
  try {
    const request = await ChangeRequests.create(body);
    await request.save();
    return request;
  } catch (err) {
    throw new ApiError(httpStatus.FORBIDDEN, err);
  }
};

const postRequestChange = async (body) => {
  try {
    const request = await ChangeRequests.create(body);
    await request.save();
    return request;
  } catch (err) {
    throw new ApiError(httpStatus.FORBIDDEN, err);
  }
};

const getRequestChanges = async (page) => {
  try {
    let skip = 0;
    const limit = 10;
    skip = page >= 1 ? (page - 1) * limit : skip;
    // return await ChangeRequests.find().sort({"createdAt": -1}).populate('user_id');
    const totalItems = await ChangeRequests.find({
      status: false,
    }).countDocuments();
    const requests = await ChangeRequests.find({ status: false })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("user_id");
    const data = {
      total: totalItems,
      data: requests,
    };
    return data;
  } catch (error) {
    throw new ApiError(httpStatus.NOT_FOUND, error);
  }
};

const getAllNotificationOfUserByUserId = async (page, userId) => {
  try {
    const limit = 10;
    const skip = page >= 1 ? (page - 1) * limit : 0;

    // Step 1: Fetch data from ChangeRequests
    const changeRequests = await ChangeRequests.find({
      notified_user: { $exists: true, $ne: null, $eq: userId },
    })
      .populate("user_id")
      .sort({ createdAt: -1 }); // sort before combining

    // Step 2: Fetch data from RelivingFormApprovalRequest
    const relivingRequests = await RelivingFormApprovalRequest.find({
      managerId: userId,
      user_request_message: { 
        $exists: true, 
        $ne: null, 
        $ne: "" 
      }    
    })
      .populate("managerId")
      .populate("user_id")
      .sort({ createdAt: -1 }); // sort before combining

    // Step 3: Combine both arrays
    const combined = [...changeRequests, ...relivingRequests];

    // Step 4: Sort combined array by createdAt (desc)
    combined.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Step 5: Paginate
    const paginatedData = combined.slice(skip, skip + limit);

    // Total count of combined notifications
    const total = combined.length;

    return {
      total,
      data: paginatedData,
    };
  } catch (error) {
    throw new ApiError(httpStatus.NOT_FOUND, error);
  }
};

const getUnSeenRequestCount = async () => {
  try {
    return await ChangeRequests.find({ isSeen: false }).sort({ createdAt: -1 }).populate("user_id");
  } catch (error) {
    throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, error);
  }
};

const deleteRequestChanges = async (data) => {
  let request='';
  try {
    if(data.deletedData.formId){
       request = await RelivingFormApprovalRequest.findById(data.id);
    }else{
      request = await ChangeRequests.findById(data.id);
    }
    if (!request) {
      throw new ApiError(httpStatus.NOT_FOUND, "Request not found");
    }
    data.status = true;
    Object.assign(request, data);
    await request.save();
    return request;
  } catch (error) {
    throw new ApiError(httpStatus.NOT_FOUND, error);
  }
};

const updateSeenNotifications = async () => {
  try {
    return await ChangeRequests.updateMany({ $set: { isSeen: true } });
  } catch (error) {
    throw new ApiError(httpStatus.NOT_FOUND, error);
  }
};

module.exports = {
  postRequestChanges,
  postRequestChange,
  getRequestChanges,
  deleteRequestChanges,
  updateSeenNotifications,
  getUnSeenRequestCount,
  getAllNotificationOfUserByUserId
};
