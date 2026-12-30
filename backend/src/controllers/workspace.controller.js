import {asyncHandler} from "../utils/asyncHandler.js"
import {ApiError} from "../utils/ApiError.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import { Workspace } from "../models/workspace.models.js"
import mongoose from "mongoose"

const createWorkspace = asyncHandler(async(req, res) =>{
    const {title, description} = req.body

    if(!title?.trim()){
        throw new ApiError(400, "Title is required")
    }

    const existingWorkspace = await Workspace.findOne({
        owner: req.user._id,
        title: title?.trim()
    })

    if(existingWorkspace){
        throw new ApiError(409, "A workspace with this title already exists. Please choose a different title")
    }
    const workspace = await Workspace.create({
        title,
        description,
        owner: req.user._id
    })

    

    return res
    .status(200)
    .json(
        new ApiResponse(201,
            {
                workspace
            },
            "Workspace created successfully"
        )
    )

})

const getWorkspaceById = asyncHandler(async(req,res) =>{
    const {workspaceId} = req.params

    if(!mongoose.isValidObjectId(workspaceId)){
        throw new ApiError(400, "ObjectId not valid")
    }
    const workspace = await Workspace.findOne({
        _id: workspaceId,
        owner: req.user._id
    })

    if(!workspace){
        throw new ApiError(404, "Workspace not found")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(200,
            {workspace},
            "Workspace fetched successfully"
        )
    )
})

    const getAllWorkspaces = asyncHandler(async(req,res) =>{
        const workspaces = await Workspace.find({owner: req.user._id}).sort({createdAt: -1})



    return res
    .status(200)
    .json(
        new ApiResponse(200,
            {workspaces},
            "Workspaces fetched successfully"
        )
    )
    })

    const deleteWorkspace = asyncHandler(async(req,res) =>{
        const {workspaceId} = req.params

        if(!mongoose.isValidObjectId(workspaceId)){
            throw new ApiError(400, "The workspace Id is not valid")
        }

        const deletedWorkspace = await Workspace.findOneAndDelete({
            _id: workspaceId,
            owner: req.user._id
        })

        if(!deletedWorkspace){
            throw new ApiError(404, "Workspace not found")
        }

        // TODO: cascade delete sources, tasks, and chunks

        return res
        .status(200)
        .json(
            new ApiResponse(200,
                {deletedWorkspace},
                "Workspace deleted successfully"
            )
        )
    })

export {createWorkspace,
    getWorkspaceById,
    getAllWorkspaces,
    deleteWorkspace
}