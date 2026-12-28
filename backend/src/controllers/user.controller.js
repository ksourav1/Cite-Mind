import {asyncHandler} from "../utils/asyncHandler.js"
import {ApiError} from "../utils/ApiError.js"
import {User} from "../models/user.models.js"
import { ApiResponse } from "../utils/ApiResponse.js"
import jwt from "jsonwebtoken"

const generateAccessAndRefreshToken = async(userId) => {
    try {
        const user = await User.findById(userId)
        const accessToken = user.generateAccessToken()
        const refreshToken = user.generateRefreshToken()

        user.refreshToken = refreshToken
        await user.save({validateBeforeSave: false})

        return {accessToken, refreshToken}
        
    } catch (error) {
        console.log("TOKEN ERROR:", error);
        throw new ApiError(500, "Something went wrong while generating access and refresh tokens")
    }
}

const registerUser = asyncHandler( async (req, res)=>{
    //get user details from backend
    //validation-not empty
    //check if the user already exists: username, email
    //check for files and avatar, upload them in cloudinary
    //create user object - create entry in db
    //remove password and refresh token from response
    //check for user creation
    //return res

    const {username, email, fullname, password} = req.body

    // if(username === ""){
    //     throw new ApiError(400, "Username should not be empty")
    // }

    if (
        [username, email, fullname, password].some((fields) =>
            fields?.trim() === "" )
    ) {
        throw new ApiError(400, "All details are required")
    }

    const userExisted = await User.findOne({
        $or: [{username}, {email}]
    })

    if(userExisted){
        throw new ApiError(409, "User already exists")
    }

    const user = await User.create({
        fullname,
        username,
        password,
        email
    })
    
    const createdUser = await User.findById(user._id).select("-password -refreshToken")

    if(!createdUser){
        throw new ApiError(409, "User is not registered properly")
    }

    return res.status(201).json(
        new ApiResponse(200, createdUser, "User registered successfully")
    )
})

const loginUser = asyncHandler(async (req, res)=>{
    //req.body = data
    //check if username or email is there or not
    //check if the user exists
    //password if correct or not
    //access and refresh tokens
    //send cookie

    const {username, email, password} = req.body

    if(!username || !email){
        throw new ApiError(400, "Username or email is required")
    }

    const user = await User.findOne({
        $or: [{username}, {email}]
    })

    if(!user){
        throw new ApiError(404, "User not found")
    }

    const isPasswordValid = await user.isPasswordCorrect(password)

    if(!isPasswordValid){
        throw new ApiError(401, "Invalid Password Credentials")
    }

    const {accessToken, refreshToken} = await generateAccessAndRefreshToken(user._id)

    const loggedInUser= await User.findById(user._id).select("-password -refreshToken")

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
        new ApiResponse(201,
            {
                user: loggedInUser, accessToken, refreshToken
            },
            "User logged in successfully"
        )
    )

})

    const logoutUser = asyncHandler(async (req, res) =>{
        //first go through a middleware to get the tokens from the cookies
        //extract the accesstoken and verify it
        //attach the object of the user to the request

        await User.findByIdAndUpdate(
            req.user._id,
            {
                $unset: {
                    refreshToken : 1
                }
            },
            {
                new: true
            }
        )

        const options = {
        httpOnly: true,
        secure: true
    }

    return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(
        new ApiResponse(201, {}, "User logged out")
    )
    })

    const refreshAccessToken = asyncHandler(async (req,res) =>{
        const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken

        if(!incomingRefreshToken){
            throw new ApiError(401, "Unauthorized request")
        }

        try {
            const decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET)
    
            const user = await User.findById(decodedToken?._id)
    
            if(!user){
                throw new ApiError(401, "Invalid refresh Token")
            }
    
            if(incomingRefreshToken !== user?.refreshToken){
                throw new ApiError(401, "Refresh Token is used or expired")
            }
    
            const options = {
            httpOnly: true,
            secure: true
            }
    
            const {accessToken, refreshToken: newRefreshToken} = await generateAccessAndRefreshToken(user._id)
            // console.log(accessToken)
            // console.log(newRefreshToken)
    
            return res
            .status(200)
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", newRefreshToken, options)
            .json(
                new ApiResponse(
                    201,
                    {
                        accessToken, refreshToken: newRefreshToken
                    },
                    "Access Token refreshed"
                )
            )
        } catch (error) {
            throw new ApiError(401, error?.message || "Invalid refresh token")
        }

    })

    const changeCurrentPassword = asyncHandler(async (req,res) =>{
        const {oldPassword, newPassword} = req.body

        if(!oldPassword || !newPassword){
            throw new ApiError(400, "oldPassword and newPassword are required")
        }

        const user = await User.findById(req.user._id)

        const ispasswordValid = await user.isPasswordCorrect(oldPassword)

        if(!ispasswordValid){
            throw new ApiError(401, "Old Password is not valid")
        }

        user.password = newPassword
        await user.save({validateBeforeSave: false})

        return res
        .status(200)
        .json(
            new ApiResponse(200,
                {},
                "Password changed successfully"
            )
        )
    })

    const getCurrentUser = asyncHandler(async (req, res) =>{
        return res
        .status(200)
        .json(
            new ApiResponse(200, req.user, "User details fetched")
        )
    })

export {registerUser,
    loginUser, logoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser
}