FROM python:3.12-slim
WORKDIR /ml
RUN pip install --no-cache-dir torch==2.8.0+cpu torchvision==0.23.0+cpu --index-url https://download.pytorch.org/whl/cpu
RUN pip install --no-cache-dir scikit-learn==1.7.2
COPY *.py .
CMD ["python","train.py"]

