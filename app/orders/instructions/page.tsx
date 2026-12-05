'use client'

import { type PreOrderFormData } from '@/app/lib/definitions'
import { PreOrderSchema } from '@/app/lib/schemas'
import { getErrorMessage, getValidationErrors } from '@/app/lib/api/errorHandler'
import { logger } from '@/app/lib/logger'
import { normalisePhoto, PhotoError } from '@/app/lib/photo'
import { PreOrdersService } from '@/app/services/preOrders.service'
import { usePreOrderStore } from '@/app/stores/preOrderStore'
import BackButton from '@/app/ui/back-button'
import StepAlert from '@/app/ui/step-alert'
import {
	ArrowPathIcon,
	CheckCircleIcon,
	PhotoIcon,
} from '@heroicons/react/24/outline'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import clsx from 'clsx'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'

const PHOTO_TIPS = [
	'Wear tight-fitting clothes (or underwear). Loose clothes make every measurement too big.',
	'Take off shoes, belts and anything in your pockets. Tie up long hair.',
	'Front photo: face the camera, feet apart, arms away from your body in an "A" shape.',
	'Side photo: turn to your left, feet and legs together, arms by your sides.',
	'Ask a friend to hold the phone upright at waist height, 2 to 3 metres away, with your whole body from head to feet in the frame.',
	'Use a plain background and good light.',
]

export default function Instructions() {
	const [error, setError] = useState<string | null>(null)
	const {
		id,
		setGender,
		setHeight,
		setWeight,
		frontImage,
		setFrontImage,
		sideImage,
		setSideImage,
		setMeasurements,
		clearStore,
	} = usePreOrderStore()

	useEffect(() => {
		clearStore()
	}, [])

	logger.log('preorder id', { id })

	const {
		mutate,
		isError,
		error: apiError,
		isSuccess,
		isPending,
		data,
	} = useMutation({
		mutationFn: PreOrdersService.uploadImagesAndData,
	})

	const {
		register,
		handleSubmit,
		watch,
		formState: { errors, isSubmitting },
	} = useForm<PreOrderFormData>({
		resolver: zodResolver(PreOrderSchema),
		defaultValues: {
			gender: 'male',
			weight: 0,
			height: 0,
		},
	})

	const instructionsFormId = 'instructions-form'
	const router = useRouter()
	const validationErrors = getValidationErrors(apiError)
	const hasServerFieldError = (field: 'height' | 'weight' | 'gender') =>
		!isPending &&
		isError &&
		validationErrors.some(
			(issue) =>
				issue.field === field || issue.field.endsWith(`.${field}`)
		)

	const handleImageUpload = async (
		e: React.ChangeEvent<HTMLInputElement>,
		type: 'front' | 'side'
	) => {
		const file = e.target.files?.[0]
		e.target.value = ''
		if (!file) return
		setError(null)

		try {
			const dataUrl = await normalisePhoto(file)
			type === 'front' ? setFrontImage(dataUrl) : setSideImage(dataUrl)
		} catch (err) {
			logger.error('Photo processing error:', err as Error)
			setError(
				err instanceof PhotoError
					? err.message
					: 'Could not process this photo. Please try again.'
			)
		}
	}

	const handleUpload = async (formData: PreOrderFormData) => {
		setError(null)
		if (!frontImage || !sideImage) {
			setError('Please upload both front and side pictures')
			return
		}
		logger.log('preorder id', id)
		mutate(
			{
				id,
				frontImage,
				sideImage,
				gender: formData.gender,
				weight: formData.weight,
				height: formData.height,
			},
			{
				onSuccess: (data) => {
					logger.log('measurements response', data)
					setGender(data.data.gender)
					setWeight(data.data.weight)
					setHeight(data.data.height)
					setMeasurements(data.data.measurementData)
					router.push('/orders/confirmation')
				},
				onError: (err) => {
					logger.error('Instructions POST error:', err)
				},
			}
		)
	}

	return (
		<div className="w-64 md:w-458 lg:w-856 mx-auto min-h-[calc(100lvh-160px)] flex flex-col justify-between items-center text-center relative">
			<BackButton />
			<header>
				<h1 className="font-bold text-2xl mb-5">Instructions</h1>
				<p className="font-normal text-sm mb-3">
					Upload one front and one side photo. How you take them
					matters more than anything else for the fit:
				</p>
				<ul className="text-left text-sm list-disc pl-5 space-y-1 max-w-2xl mx-auto">
					{PHOTO_TIPS.map((tip) => (
						<li key={tip}>{tip}</li>
					))}
				</ul>
			</header>

			<section className="w-full max-w-4xl mx-auto p-4">
				<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
					{/* Front picture */}
					<div className="relative aspect-[3/4] bg-gray-100 rounded-lg overflow-hidden flex flex-col items-center justify-center border-2 border-dashed border-gray-300 cursor-pointer hover:border-blue-500 transition-colors">
						<input
							type="file"
							accept="image/*"
							className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
							onChange={(e) => handleImageUpload(e, 'front')}
							disabled={isPending}
						/>
						{frontImage ? (
							<img
								src={frontImage}
								alt="Front preview"
								className="w-full h-full object-contain"
							/>
						) : (
							<div className="text-center p-4">
								<PhotoIcon className="w-12 h-12 mx-auto text-gray-400" />
								<p className="mt-2 text-sm text-gray-600">
									Tap to add front photo (facing camera, A-pose)
								</p>
							</div>
						)}
					</div>

					{/* Side picture */}
					<div className="relative aspect-[3/4] bg-gray-100 rounded-lg overflow-hidden flex flex-col items-center justify-center border-2 border-dashed border-gray-300 cursor-pointer hover:border-blue-500 transition-colors">
						<input
							type="file"
							accept="image/*"
							className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
							onChange={(e) => handleImageUpload(e, 'side')}
							disabled={isPending}
						/>
						{sideImage ? (
							<img
								src={sideImage}
								alt="Side preview"
								className="w-full h-full object-contain"
							/>
						) : (
							<div className="text-center p-4">
								<PhotoIcon className="w-12 h-12 mx-auto text-gray-400" />
								<p className="mt-2 text-sm text-gray-600">
									Tap to add side photo (turned left, feet together)
								</p>
							</div>
						)}
					</div>
				</div>
				<form
					id={instructionsFormId}
					onSubmit={handleSubmit(handleUpload)}
					className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-4">
					{/* GENDER */}
					<div className="flex items-center justify-between text-gray-700 font-medium lg:pr-6 lg:border-gray-300 border-r">
						<span className="w-full text-start">Gender</span>
						<div className="flex items-center space-x-3">
							<label className="flex items-center space-x-1">
								<input
									type="radio"
									value="male"
									{...register('gender')}
									className="form-radio"
								/>
								<span className="text-sm">Male</span>
							</label>
							<label className="flex items-center space-x-1">
								<input
									type="radio"
									value="female"
									{...register('gender')}
									className="form-radio"
								/>
								<span className="text-sm">Female</span>
							</label>
						</div>
					</div>

					{/* HEIGHT */}
					<div className="flex items-center justify-between text-gray-700 font-medium lg:pr-6 lg:border-gray-300 border-r">
						<span className="w-full text-start">Height (cm)</span>
						<input
							type="number"
							{...register('height')}
							className={clsx(
								'w-full h-11 px-2 py-1 border rounded text-right',
								{
									'border-red-500':
										errors.height ||
										hasServerFieldError('height'),
								}
							)}
							step="1"
							min="150"
							max="220"
						/>
					</div>

					{/* WEIGHT */}
					<div className="flex items-center justify-between text-gray-700 font-medium">
						<span className="w-full text-start">Weight (kg)</span>
						<input
							type="number"
							{...register('weight')}
							className={clsx(
								'w-full h-11 px-2 py-1 border rounded text-right',
								{
									'border-red-500':
										errors.weight ||
										hasServerFieldError('weight'),
								}
							)}
							step="0.1"
							min="0"
						/>
					</div>
				</form>
				<div className="w-full min-h-5 flex flex-col gap-1 justify-start">
					{errors.gender && (
						<p className="text-sm text-red-600 text-left">
							{errors.gender.message}
						</p>
					)}
					{errors.height && (
						<p className="text-sm text-red-600 text-left">
							{errors.height.message}
						</p>
					)}
					{errors.weight && (
						<p className="text-sm text-red-600 text-left">
							{errors.weight.message}
						</p>
					)}
				</div>

				<div className="mt-4 text-sm md:text-base space-y-3">
					{isSuccess && !error && !isError && (
						<div className="p-3 bg-green-50 text-green-700 rounded-lg flex items-center justify-center gap-2">
							<CheckCircleIcon className="w-5 h-5" />
							<small>Images uploaded successfully!</small>
						</div>
					)}

					{(error || isError) && (
						<StepAlert>
							{error ??
								(validationErrors.length > 0 ? (
									validationErrors.length === 1 ? (
										validationErrors[0].message
									) : (
										<ul className="space-y-1">
											{validationErrors.map(
												(issue, index) => (
													<li
														key={`${issue.field}-${index}`}>
														{issue.message}
													</li>
												)
											)}
										</ul>
									)
								) : (
									getErrorMessage(
										apiError,
										'Unable to process your photos. Please try again.',
									)
								))}
						</StepAlert>
					)}
				</div>
			</section>

			<footer className="w-full">
				<div className="w-full flex justify-between items-center gap-5">
					<button
						type="submit"
						form={instructionsFormId}
						className={clsx(
							'w-full h-14 rounded-lg border-2 flex justify-center items-center gap-2 transition-all ease-in-out',
							{
								'bg-gray-300 text-gray-500 border-gray-300 cursor-not-allowed pointer-events-none':
									isPending,
								'bg-black text-white border-black hover:bg-radial-circle hover:from-gray-700 hover:to-gray-900 hover:tracking-widest hover:shadow-gray-700 hover:shadow-lg':
									!isPending,
							}
						)}
						disabled={isPending}>
						{isPending ? (
							<>
								<ArrowPathIcon className="w-5 h-5 animate-spin" />
								Uploading...
							</>
						) : (
							<span>Next</span>
						)}
					</button>
				</div>
			</footer>
		</div>
	)
}
